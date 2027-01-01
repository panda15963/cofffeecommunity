"use server";

import { revalidatePath } from "next/cache";
import {
  BEAN_REWARD_RULES,
  buildBeanEconomySnapshot,
  getKstDateKey,
  getShopItemById,
  parseStoredBeanEconomy,
  type BeanEconomySnapshot,
  type EconomyLedgerEntry,
  type StoredBeanEconomy,
} from "@/lib/economy/beansEconomy";
import { fetchUserActivityCounts } from "@/lib/economy/server";
import type { BrewRecipe } from "@/lib/domain/types";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";
import { getAppMeta, updateUserAppMetadata } from "@/lib/supabase/appMetadata";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "./cafes";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface CheckinActionData {
  snapshot: BeanEconomySnapshot;
  earnedTotal: number;
  streakBonus: number;
  alreadyCheckedIn: boolean;
}

export async function dailyCheckinAction(): Promise<
  ActionResult<CheckinActionData>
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
      error: "출석체크를 하려면 먼저 로그인해 주세요.",
    };
  }

  const stored = parseStoredBeanEconomy(getAppMeta(user).bean_economy);
  const counts = await fetchUserActivityCounts(supabase, user.id);
  const todayKey = getKstDateKey(0);
  const yesterdayKey = getKstDateKey(-1);

  if (stored.checkinDates.includes(todayKey)) {
    const snapshot = buildBeanEconomySnapshot(stored, counts);
    return {
      ok: true,
      data: {
        snapshot,
        earnedTotal: 0,
        streakBonus: 0,
        alreadyCheckedIn: true,
      },
    };
  }

  const nextStreak = stored.checkinDates.includes(yesterdayKey)
    ? stored.checkinStreak + 1
    : 1;

  let streakBonus = 0;
  if (nextStreak % 7 === 0) {
    streakBonus = BEAN_REWARD_RULES.streak7Bonus;
  } else if (nextStreak === 3) {
    streakBonus = BEAN_REWARD_RULES.streak3Bonus;
  }

  const earnedTotal = BEAN_REWARD_RULES.dailyCheckin + streakBonus;
  const nowIso = new Date().toISOString();

  const newEntries: EconomyLedgerEntry[] = [
    {
      id: `checkin-${todayKey}`,
      type: "checkin",
      delta: BEAN_REWARD_RULES.dailyCheckin,
      labelKo: `일일 출석체크 (${nextStreak}일 연속)`,
      labelEn: `Daily Check-in (Day ${nextStreak})`,
      createdAt: nowIso,
    },
  ];

  if (streakBonus > 0) {
    newEntries.unshift({
      id: `bonus-${todayKey}`,
      type: "streak_bonus",
      delta: streakBonus,
      labelKo: `${nextStreak}일 연속 출석 보너스`,
      labelEn: `${nextStreak}-Day Streak Bonus`,
      createdAt: nowIso,
    });
  }

  const nextStored: StoredBeanEconomy = {
    ...stored,
    checkinDates: [...stored.checkinDates, todayKey].slice(-90),
    checkinStreak: nextStreak,
    checkinEarned: stored.checkinEarned + earnedTotal,
    history: [...newEntries, ...stored.history].slice(0, 20),
  };

  const saveRes = await updateUserAppMetadata(user, {
    bean_economy: nextStored,
  });

  if (!saveRes.ok) {
    return {
      ok: false,
      error: saveRes.error || "출석체크 저장에 실패했습니다.",
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/profile");

  const snapshot = buildBeanEconomySnapshot(nextStored, counts);
  return {
    ok: true,
    data: {
      snapshot,
      earnedTotal,
      streakBonus,
      alreadyCheckedIn: false,
    },
  };
}

export async function purchaseShopItemAction(
  itemId: string
): Promise<ActionResult<BeanEconomySnapshot>> {
  const item = getShopItemById(itemId);
  if (!item) {
    return { ok: false, error: "존재하지 않는 상점 아이템입니다." };
  }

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
      error: "아이템을 구매하려면 먼저 로그인해 주세요.",
    };
  }

  const stored = parseStoredBeanEconomy(getAppMeta(user).bean_economy);
  const counts = await fetchUserActivityCounts(supabase, user.id);
  const currentSnapshot = buildBeanEconomySnapshot(stored, counts);

  if (stored.ownedItemIds.includes(item.id)) {
    return { ok: false, error: "이미 보유 중인 배지입니다." };
  }

  if (currentSnapshot.balance < item.price) {
    return {
      ok: false,
      error: `원두 포인트가 부족합니다. (${item.price - currentSnapshot.balance} 원두 부족)`,
    };
  }

  const entry: EconomyLedgerEntry = {
    id: `buy-${item.id}-${Date.now()}`,
    type: "purchase",
    delta: -item.price,
    labelKo: `${item.emoji} ${item.nameKo} 배지 구매`,
    labelEn: `Purchased ${item.emoji} ${item.nameEn}`,
    createdAt: new Date().toISOString(),
  };

  const nextStored: StoredBeanEconomy = {
    ...stored,
    spentPoints: stored.spentPoints + item.price,
    ownedItemIds: [...stored.ownedItemIds, item.id],
    equippedBadgeId: stored.equippedBadgeId ?? item.id,
    history: [entry, ...stored.history].slice(0, 20),
  };

  const saveRes = await updateUserAppMetadata(user, {
    bean_economy: nextStored,
  });

  if (!saveRes.ok) {
    return { ok: false, error: saveRes.error || "구매 처리에 실패했습니다." };
  }

  revalidatePath("/", "layout");
  revalidatePath("/profile");
  revalidatePath("/");

  return {
    ok: true,
    data: buildBeanEconomySnapshot(nextStored, counts),
  };
}

export async function equipShopItemAction(
  itemId: string | null
): Promise<ActionResult<BeanEconomySnapshot>> {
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
      error: "먼저 로그인해 주세요.",
    };
  }

  const stored = parseStoredBeanEconomy(getAppMeta(user).bean_economy);
  const counts = await fetchUserActivityCounts(supabase, user.id);

  if (itemId !== null && !stored.ownedItemIds.includes(itemId)) {
    return { ok: false, error: "보유하지 않은 배지는 장착할 수 없습니다." };
  }

  const nextStored: StoredBeanEconomy = {
    ...stored,
    equippedBadgeId: itemId,
  };

  const saveRes = await updateUserAppMetadata(user, {
    bean_economy: nextStored,
  });

  if (!saveRes.ok) {
    return { ok: false, error: saveRes.error || "배지 설정에 실패했습니다." };
  }

  revalidatePath("/", "layout");
  revalidatePath("/profile");

  return {
    ok: true,
    data: buildBeanEconomySnapshot(nextStored, counts),
  };
}

export interface TipPostResult {
  snapshot: BeanEconomySnapshot;
  postTipTotal: number;
}

/**
 * Transfers 10 Bean Points from the signed-in reader to the author of a helpful
 * post/recipe. All balance checks, deduplication, and credit transfers execute
 * strictly server-side using tamper-proof `auth.users.app_metadata`.
 */
export async function tipPostAuthorAction(
  postId: string
): Promise<ActionResult<TipPostResult>> {
  if (!UUID_REGEX.test(postId)) {
    return { ok: false, error: "데모 게시글에는 원두 선물을 보낼 수 없습니다." };
  }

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
      error: "원두 응원 선물을 보내려면 먼저 로그인해 주세요.",
    };
  }

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return {
      ok: false,
      error: "보안 저장소 설정(SUPABASE_SERVICE_ROLE_KEY)이 필요합니다.",
    };
  }

  const { data: postRow, error: postErr } = await serviceClient
    .from("homecafe_posts")
    .select("id, user_id, title, recipe")
    .eq("id", postId)
    .maybeSingle();

  if (postErr || !postRow) {
    return { ok: false, error: "게시글을 찾을 수 없습니다." };
  }

  if (postRow.user_id === user.id) {
    return { ok: false, error: "본인 게시글에는 원두를 선물할 수 없습니다." };
  }

  const tipAmount = BEAN_REWARD_RULES.postTipAmount;
  const senderStored = parseStoredBeanEconomy(getAppMeta(user).bean_economy);
  if (senderStored.tippedPostIds.includes(postId)) {
    return { ok: false, error: "이미 이 게시글에 원두 응원을 보냈습니다." };
  }

  const senderCounts = await fetchUserActivityCounts(supabase, user.id);
  const senderSnapshot = buildBeanEconomySnapshot(senderStored, senderCounts);
  if (senderSnapshot.balance < tipAmount) {
    return {
      ok: false,
      error: `원두 포인트가 부족합니다. (${tipAmount} 원두 필요)`,
    };
  }

  // Fetch recipient auth record via service role
  const { data: recipientRes, error: recErr } =
    await serviceClient.auth.admin.getUserById(postRow.user_id);
  if (recErr || !recipientRes?.user) {
    return { ok: false, error: "작성자 정보를 확인할 수 없습니다." };
  }

  const nowIso = new Date().toISOString();
  const shortTitle = String(postRow.title ?? "").slice(0, 32);

  // 1. Deduct from sender's server-only app_metadata
  const senderEntry: EconomyLedgerEntry = {
    id: `tip-sent-${postId}-${Date.now()}`,
    type: "tip_sent",
    delta: -tipAmount,
    labelKo: `'${shortTitle}' 게시글 원두 응원 선물`,
    labelEn: `Tipped '${shortTitle}'`,
    createdAt: nowIso,
  };
  const nextSenderStored: StoredBeanEconomy = {
    ...senderStored,
    spentPoints: senderStored.spentPoints + tipAmount,
    tippedPostIds: [...senderStored.tippedPostIds, postId].slice(-200),
    history: [senderEntry, ...senderStored.history].slice(0, 25),
  };

  const senderSave = await updateUserAppMetadata(user, {
    bean_economy: nextSenderStored,
  });
  if (!senderSave.ok) {
    return { ok: false, error: senderSave.error ?? "선물 차감에 실패했습니다." };
  }

  // 2. Credit recipient's server-only app_metadata
  const recipientUser = recipientRes.user;
  const recipientStored = parseStoredBeanEconomy(
    getAppMeta(recipientUser).bean_economy
  );
  const recipientEntry: EconomyLedgerEntry = {
    id: `tip-recv-${postId}-${Date.now()}`,
    type: "tip_received",
    delta: tipAmount,
    labelKo: `'${shortTitle}' 원두 응원 선물 도착`,
    labelEn: `Received tip on '${shortTitle}'`,
    createdAt: nowIso,
  };
  const nextRecipientStored: StoredBeanEconomy = {
    ...recipientStored,
    receivedBonusPoints: recipientStored.receivedBonusPoints + tipAmount,
    history: [recipientEntry, ...recipientStored.history].slice(0, 25),
  };

  const recipientSave = await updateUserAppMetadata(recipientUser, {
    bean_economy: nextRecipientStored,
  });
  if (!recipientSave.ok) {
    // Roll back sender's deduction so points are never lost on partial failure
    await updateUserAppMetadata(user, { bean_economy: senderStored });
    return {
      ok: false,
      error:
        recipientSave.error ??
        "작성자 적립에 실패해 차감된 원두를 자동 복구했습니다.",
    };
  }

  // 3. Increment server-tracked tip total on post recipe JSON
  const currentRecipe = ((postRow.recipe ?? {}) as BrewRecipe) || {};
  const nextTipTotal = (Number(currentRecipe.tip_beans) || 0) + tipAmount;
  await serviceClient
    .from("homecafe_posts")
    .update({
      recipe: {
        ...currentRecipe,
        tip_beans: nextTipTotal,
      },
    })
    .eq("id", postId);

  // 4. Notify recipient (respects RLS length <= 200 and actor <> user)
  const { data: senderProfile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();
  const senderName =
    senderProfile?.display_name ??
    (user.user_metadata?.full_name as string | undefined) ??
    "브루어";

  await serviceClient.from("notifications").insert({
    user_id: postRow.user_id,
    actor_id: user.id,
    type: "like",
    post_id: postId,
    message: `${senderName}님이 '${shortTitle}' 글에 ${tipAmount} 원두를 응원 선물했습니다!`.slice(
      0,
      195
    ),
  });

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/profile");

  return {
    ok: true,
    data: {
      snapshot: buildBeanEconomySnapshot(nextSenderStored, senderCounts),
      postTipTotal: nextTipTotal,
    },
  };
}

export interface AcceptQaAnswerResult {
  acceptedCommentId: string;
  snapshot: BeanEconomySnapshot;
}

/**
 * Allows the author of a Q&A post to accept one helpful comment.
 * Awards +25 Beans to the answerer and +5 thank-you Beans to the question author.
 */
export async function acceptQaAnswerAction(
  postId: string,
  commentId: string
): Promise<ActionResult<AcceptQaAnswerResult>> {
  if (!UUID_REGEX.test(postId) || !UUID_REGEX.test(commentId)) {
    return { ok: false, error: "데모 게시글/댓글에서는 채택 기능을 사용할 수 없습니다." };
  }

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
      error: "답변을 채택하려면 먼저 로그인해 주세요.",
    };
  }

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return {
      ok: false,
      error: "보안 저장소 설정(SUPABASE_SERVICE_ROLE_KEY)이 필요합니다.",
    };
  }

  const { data: postRow, error: postErr } = await serviceClient
    .from("homecafe_posts")
    .select("id, user_id, title, recipe")
    .eq("id", postId)
    .maybeSingle();

  if (postErr || !postRow) {
    return { ok: false, error: "질문 게시글을 찾을 수 없습니다." };
  }

  if (postRow.user_id !== user.id) {
    return { ok: false, error: "질문 작성자만 답변을 채택할 수 있습니다." };
  }

  const currentRecipe = ((postRow.recipe ?? {}) as BrewRecipe) || {};
  if (currentRecipe.category !== "question") {
    return { ok: false, error: "질문/Q&A 게시글에서만 답변을 채택할 수 있습니다." };
  }

  if (currentRecipe.accepted_comment_id) {
    return { ok: false, error: "이미 채택된 답변이 있는 질문입니다." };
  }

  const { data: commentRow, error: commentErr } = await serviceClient
    .from("post_comments")
    .select("id, post_id, user_id")
    .eq("id", commentId)
    .eq("post_id", postId)
    .maybeSingle();

  if (commentErr || !commentRow) {
    return { ok: false, error: "댓글을 찾을 수 없습니다." };
  }

  if (commentRow.user_id === user.id) {
    return { ok: false, error: "본인이 작성한 댓글은 채택할 수 없습니다." };
  }

  // Atomically persist accepted_comment_id only if not already accepted (prevents double-click race)
  const { data: updatedPost, error: updateErr } = await serviceClient
    .from("homecafe_posts")
    .update({
      recipe: {
        ...currentRecipe,
        accepted_comment_id: commentId,
      },
    })
    .eq("id", postId)
    .is("recipe->accepted_comment_id", null)
    .select("id")
    .maybeSingle();

  if (updateErr) {
    return { ok: false, error: "답변 채택 저장에 실패했습니다." };
  }
  if (!updatedPost) {
    return { ok: false, error: "이미 채택된 답변이 있는 질문입니다." };
  }

  const nowIso = new Date().toISOString();
  const shortTitle = String(postRow.title ?? "").slice(0, 30);

  // Reward answerer (+25 Beans)
  const { data: answererRes } = await serviceClient.auth.admin.getUserById(
    commentRow.user_id
  );
  if (answererRes?.user) {
    const answererStored = parseStoredBeanEconomy(
      getAppMeta(answererRes.user).bean_economy
    );
    const answererEntry: EconomyLedgerEntry = {
      id: `qa-accept-${commentId}`,
      type: "qa_accepted",
      delta: BEAN_REWARD_RULES.qaAccepted,
      labelKo: `Q&A 답변 채택 보너스 ('${shortTitle}')`,
      labelEn: `Accepted Q&A Answer ('${shortTitle}')`,
      createdAt: nowIso,
    };
    await updateUserAppMetadata(answererRes.user, {
      bean_economy: {
        ...answererStored,
        receivedBonusPoints:
          answererStored.receivedBonusPoints + BEAN_REWARD_RULES.qaAccepted,
        history: [answererEntry, ...answererStored.history].slice(0, 25),
      } satisfies StoredBeanEconomy,
    });
  }

  // Thank-you reward for question author (+5 Beans)
  const authorStored = parseStoredBeanEconomy(getAppMeta(user).bean_economy);
  const authorEntry: EconomyLedgerEntry = {
    id: `qa-close-${postId}`,
    type: "qa_accepted",
    delta: BEAN_REWARD_RULES.qaAuthorThankYou,
    labelKo: `Q&A 답변 채택 감사 보너스`,
    labelEn: `Q&A Answer Accepted Bonus`,
    createdAt: nowIso,
  };
  const nextAuthorStored: StoredBeanEconomy = {
    ...authorStored,
    receivedBonusPoints:
      authorStored.receivedBonusPoints + BEAN_REWARD_RULES.qaAuthorThankYou,
    history: [authorEntry, ...authorStored.history].slice(0, 25),
  };
  await updateUserAppMetadata(user, { bean_economy: nextAuthorStored });

  // Notify answerer
  await serviceClient.from("notifications").insert({
    user_id: commentRow.user_id,
    actor_id: user.id,
    type: "comment",
    post_id: postId,
    message: `'${shortTitle}' 질문에서 답변이 채택되어 +${BEAN_REWARD_RULES.qaAccepted} 원두가 적립되었습니다!`.slice(
      0,
      195
    ),
  });

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/profile");

  const authorCounts = await fetchUserActivityCounts(supabase, user.id);
  return {
    ok: true,
    data: {
      acceptedCommentId: commentId,
      snapshot: buildBeanEconomySnapshot(nextAuthorStored, authorCounts),
    },
  };
}
