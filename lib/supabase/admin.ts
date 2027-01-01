import { createClient } from "@supabase/supabase-js";
import { getShopItemById, parseStoredBeanEconomy } from "@/lib/economy/beansEconomy";
import { getSupabaseEnv } from "./env";
import { createSupabaseServerClient } from "./server";

export interface AdminAccessResult {
  isSignedIn: boolean;
  isAdmin: boolean;
  userId: string | null;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  equippedBadgeEmoji: string | null;
  role: "admin" | "user" | null;
}

function getConfiguredAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? "";
  return new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

/**
 * Server-only Supabase admin client (uses SUPABASE_SERVICE_ROLE_KEY if set).
 * Always gate behind `getAdminAccess()` before calling!
 */
export function createSupabaseServiceClient() {
  const env = getSupabaseEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!env || !serviceRoleKey) return null;

  return createClient(env.url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function getAdminAccess(): Promise<AdminAccessResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      isSignedIn: false,
      isAdmin: false,
      userId: null,
      email: null,
      displayName: null,
      avatarUrl: null,
      equippedBadgeEmoji: null,
      role: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      isSignedIn: false,
      isAdmin: false,
      userId: null,
      email: null,
      displayName: null,
      avatarUrl: null,
      equippedBadgeEmoji: null,
      role: null,
    };
  }

  const email = user.email?.toLowerCase() ?? null;
  const adminEmails = getConfiguredAdminEmails();
  const isEnvAdmin = Boolean(email && adminEmails.has(email));

  let dbRole: "admin" | "user" = "user";
  let displayName: string | null = null;
  let avatarUrl: string | null =
    (user.user_metadata?.avatar_url as string | undefined) ?? null;
  try {
    const { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .select("role, display_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    if (profileErr) {
      const { data: basicProfile } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("id", user.id)
        .maybeSingle();
      if (basicProfile?.display_name) {
        displayName = String(basicProfile.display_name);
      }
      if (basicProfile?.avatar_url) {
        avatarUrl = String(basicProfile.avatar_url);
      }
      if (isEnvAdmin) dbRole = "admin";
    } else {
      if (profile?.display_name) {
        displayName = String(profile.display_name);
      }
      if (profile?.avatar_url) {
        avatarUrl = String(profile.avatar_url);
      }

      if (profile?.role === "admin") {
        dbRole = "admin";
      } else if (isEnvAdmin) {
        // Automatically promote env-listed admin email in DB once the role column exists
        const serviceClient = createSupabaseServiceClient();
        if (serviceClient) {
          await serviceClient
            .from("profiles")
            .update({ role: "admin" })
            .eq("id", user.id);
        }
        dbRole = "admin";
      }
    }
  } catch {
    if (isEnvAdmin) dbRole = "admin";
  }

  const storedEconomy = parseStoredBeanEconomy(
    (user.app_metadata as Record<string, unknown> | undefined)?.bean_economy
  );
  const equippedBadgeEmoji =
    getShopItemById(storedEconomy.equippedBadgeId)?.emoji ?? null;

  const isAdmin = dbRole === "admin" || isEnvAdmin;
  return {
    isSignedIn: true,
    isAdmin,
    userId: user.id,
    email,
    displayName,
    avatarUrl,
    equippedBadgeEmoji,
    role: isAdmin ? "admin" : "user",
  };
}
