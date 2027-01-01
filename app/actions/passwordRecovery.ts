"use server";

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";
import { getAppMeta, updateUserAppMetadata } from "@/lib/supabase/appMetadata";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

interface StoredRecoverySecurity {
  salt: string;
  hash: string;
  issuedAt: string;
  failedAttempts: number;
  lockedUntil: number | null;
}

const resetSchema = z.object({
  email: z.string().trim().email("올바른 이메일 주소를 입력해 주세요."),
  recoveryCode: z
    .string()
    .trim()
    .min(8, "보안 복구 코드를 입력해 주세요.")
    .max(40),
  newPassword: z
    .string()
    .min(8, "새 비밀번호는 8자 이상으로 입력해 주세요.")
    .max(72, "비밀번호는 72자 이하로 입력해 주세요."),
});

const registerEmailSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(2, "닉네임은 2자 이상 입력해 주세요.")
    .max(24, "닉네임은 24자 이하로 입력해 주세요."),
  email: z.string().trim().email("올바른 이메일 주소를 입력해 주세요."),
  password: z
    .string()
    .min(8, "비밀번호는 8자 이상으로 입력해 주세요.")
    .max(72, "비밀번호는 72자 이하로 입력해 주세요."),
  agreeTerms: z.literal(true, {
    message: "이용약관 및 개인정보처리방침에 동의해 주세요.",
  }),
});

function normalizeRecoveryCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function generateFormattedRecoveryCode(): string {
  const bytes = randomBytes(12);
  let chars = "";
  for (let i = 0; i < 12; i++) {
    chars += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `BREW-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

function hashRecoveryCode(normalizedCode: string, saltHex: string): string {
  return scryptSync(normalizedCode, saltHex, 32).toString("hex");
}

function parseRecoverySecurity(raw: unknown): StoredRecoverySecurity | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.salt !== "string" || typeof obj.hash !== "string") {
    return null;
  }
  return {
    salt: obj.salt,
    hash: obj.hash,
    issuedAt:
      typeof obj.issuedAt === "string"
        ? obj.issuedAt
        : new Date().toISOString(),
    failedAttempts: Math.max(0, Number(obj.failedAttempts ?? 0) || 0),
    lockedUntil:
      typeof obj.lockedUntil === "number" && Number.isFinite(obj.lockedUntil)
        ? obj.lockedUntil
        : null,
  };
}

function createHashedRecoveryRecord(code: string): StoredRecoverySecurity {
  const salt = randomBytes(16).toString("hex");
  const normalized = normalizeRecoveryCode(code);
  const hash = hashRecoveryCode(normalized, salt);
  return {
    salt,
    hash,
    issuedAt: new Date().toISOString(),
    failedAttempts: 0,
    lockedUntil: null,
  };
}

async function findAuthUserByEmail(
  emailLower: string
): Promise<User | null> {
  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) return null;

  const perPage = 1000;
  for (let page = 1; page <= 5; page++) {
    const { data, error } = await serviceClient.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error || !data?.users) return null;

    const match = data.users.find(
      (u) => u.email?.trim().toLowerCase() === emailLower
    );
    if (match) return match;
    if (data.users.length < perPage) break;
  }
  return null;
}

export interface RegisterEmailResult {
  recoveryCode: string;
}

/**
 * Registers an email+password account server-side with `email_confirm: true`
 * and an immediately hashed one-time recovery code in server-only `app_metadata`.
 * Eliminates Supabase SMTP confirmation-email failures and rate limits.
 */
export async function registerEmailAccountAction(input: {
  nickname: string;
  email: string;
  password: string;
  agreeTerms: boolean;
}): Promise<ActionResult<RegisterEmailResult>> {
  const parsed = registerEmailSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요.",
    };
  }

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return {
      ok: false,
      error:
        "서버에 SUPABASE_SERVICE_ROLE_KEY가 설정되어 있지 않습니다. 소셜 로그인을 이용하거나 환경변수를 확인해 주세요.",
    };
  }

  const recoveryCode = generateFormattedRecoveryCode();
  const recoveryRecord = createHashedRecoveryRecord(recoveryCode);

  const { data, error } = await serviceClient.auth.admin.createUser({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.nickname,
      name: parsed.data.nickname,
    },
    app_metadata: {
      onboarding_completed: true,
      onboarding_pending: false,
      terms_agreed_at: new Date().toISOString(),
      recovery_security: recoveryRecord,
    },
  });

  if (error || !data.user) {
    const msg = (error?.message ?? "").toLowerCase();
    if (
      msg.includes("already been registered") ||
      msg.includes("already registered") ||
      msg.includes("duplicate")
    ) {
      return {
        ok: false,
        error: "이미 가입된 이메일입니다. 로그인 탭에서 로그인해 주세요.",
      };
    }
    return {
      ok: false,
      error: error?.message || "회원가입 처리 중 오류가 발생했습니다.",
    };
  }

  // Ensure display_name on profiles matches chosen nickname
  await serviceClient
    .from("profiles")
    .update({ display_name: parsed.data.nickname })
    .eq("id", data.user.id);

  return {
    ok: true,
    data: {
      recoveryCode,
    },
  };
}

export interface GeneratedRecoveryCodeData {
  code: string;
  issuedAt: string;
}

/**
 * Generates (or rotates) a cryptographically random one-time recovery code for
 * the currently signed-in user. Only the salted scrypt hash is persisted inside
 * server-only `auth.users.app_metadata`.
 */
export async function generateRecoveryCodeAction(): Promise<
  ActionResult<GeneratedRecoveryCodeData>
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase 연결이 필요합니다." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "복구 코드를 발급하려면 먼저 로그인해 주세요.",
    };
  }

  const code = generateFormattedRecoveryCode();
  const record = createHashedRecoveryRecord(code);

  const saveRes = await updateUserAppMetadata(user, {
    recovery_security: record,
  });

  if (!saveRes.ok) {
    return {
      ok: false,
      error: saveRes.error ?? "보안 복구 코드 저장에 실패했습니다.",
    };
  }

  return {
    ok: true,
    data: {
      code,
      issuedAt: record.issuedAt,
    },
  };
}

export interface ResetWithCodeResult {
  nextRecoveryCode: string;
}

/**
 * Resets an account password immediately without sending any email by verifying
 * a user's one-time recovery code against the salted scrypt hash in server-only
 * `app_metadata`. Enforces constant-time comparison, brute-force lockout, and
 * immediate code rotation on success.
 */
export async function resetPasswordWithRecoveryCodeAction(input: {
  email: string;
  recoveryCode: string;
  newPassword: string;
}): Promise<ActionResult<ResetWithCodeResult>> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요.",
    };
  }

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return {
      ok: false,
      error:
        "서버에 SUPABASE_SERVICE_ROLE_KEY가 설정되어 있어야 복구 코드 재설정을 사용할 수 있습니다.",
    };
  }

  const emailLower = parsed.data.email.toLowerCase();
  const normalizedInput = normalizeRecoveryCode(parsed.data.recoveryCode);
  const genericMismatchError =
    "이메일 또는 보안 복구 코드가 올바르지 않습니다.";

  const targetUser = await findAuthUserByEmail(emailLower);
  const stored = parseRecoverySecurity(
    getAppMeta(targetUser).recovery_security
  );

  if (!targetUser || !stored) {
    // Constant-time dummy work to resist email enumeration
    scryptSync(normalizedInput || "dummy", "0000000000000000", 32);
    return { ok: false, error: genericMismatchError };
  }

  const now = Date.now();
  if (stored.lockedUntil && now < stored.lockedUntil) {
    const minsLeft = Math.max(1, Math.ceil((stored.lockedUntil - now) / 60000));
    return {
      ok: false,
      error: `보안을 위해 복구 코드 시도가 잠시 잠겼습니다. ${minsLeft}분 후 다시 시도해 주세요.`,
    };
  }

  const candidateHash = hashRecoveryCode(normalizedInput, stored.salt);
  const expectedBuf = Buffer.from(stored.hash, "hex");
  const candidateBuf = Buffer.from(candidateHash, "hex");
  const isValid =
    expectedBuf.length === candidateBuf.length &&
    timingSafeEqual(expectedBuf, candidateBuf);

  if (!isValid) {
    const nextFailed = stored.failedAttempts + 1;
    const lockedUntil =
      nextFailed >= MAX_FAILED_ATTEMPTS ? now + LOCK_DURATION_MS : null;

    await updateUserAppMetadata(targetUser, {
      recovery_security: {
        ...stored,
        failedAttempts: lockedUntil ? 0 : nextFailed,
        lockedUntil,
      } satisfies StoredRecoverySecurity,
    });

    if (lockedUntil) {
      return {
        ok: false,
        error:
          "복구 코드를 5회 잘못 입력해 15분간 시도가 잠겼습니다. 잠시 후 다시 시도해 주세요.",
      };
    }

    return { ok: false, error: genericMismatchError };
  }

  // Rotate recovery code immediately (1-time use) and update password atomically
  const nextRecoveryCode = generateFormattedRecoveryCode();
  const nextRecord = createHashedRecoveryRecord(nextRecoveryCode);

  const { error: updateErr } = await serviceClient.auth.admin.updateUserById(
    targetUser.id,
    {
      password: parsed.data.newPassword,
      app_metadata: {
        ...getAppMeta(targetUser),
        recovery_security: nextRecord,
      },
    }
  );

  if (updateErr) {
    return {
      ok: false,
      error: updateErr.message || "비밀번호 변경에 실패했습니다.",
    };
  }

  return {
    ok: true,
    data: {
      nextRecoveryCode,
    },
  };
}
