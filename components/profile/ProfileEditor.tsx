"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Plus,
  Wrench,
  X,
} from "lucide-react";
import { deleteMyAccountAction } from "@/app/actions/account";
import {
  updateProfileAction,
  type ProfileEditableData,
} from "@/app/actions/profile";
import { LoginTriggerButton } from "@/components/auth/LoginTriggerButton";
import { useLoginModal } from "@/components/auth/LoginModalContext";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { useLocale } from "@/lib/i18n/LocaleContext";

const RECOMMENDED_GEAR = [
  "Hario V60",
  "Kalita Wave",
  "Origami Dripper",
  "AeroPress",
  "Flair 58",
  "Comandante C40",
  "1Zpresso K-Ultra",
  "Niche Zero",
  "Fellow Stagg EKG",
  "Acaia Lunar",
  "Timemore Scale",
] as const;

interface ProfileEditorProps {
  initialProfile: ProfileEditableData;
  isSignedIn: boolean;
  statsSlot: React.ReactNode;
  stampsSlot: React.ReactNode;
}

export function ProfileEditor({
  initialProfile,
  isSignedIn,
  statsSlot,
  stampsSlot,
}: ProfileEditorProps) {
  const router = useRouter();
  const { openLoginModal } = useLoginModal();
  const { pick } = useLocale();

  const [profile, setProfile] = useState<ProfileEditableData>(initialProfile);
  const [editing, setEditing] = useState(false);
  const [showDeleteBox, setShowDeleteBox] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Draft fields
  const [displayName, setDisplayName] = useState(initialProfile.display_name);
  const [username, setUsername] = useState(initialProfile.username);
  const [bio, setBio] = useState(initialProfile.bio);
  const [avatarUrls, setAvatarUrls] = useState<string[]>(
    initialProfile.avatar_url ? [initialProfile.avatar_url] : []
  );
  const [gearList, setGearList] = useState<string[]>(initialProfile.gear_list);
  const [customGear, setCustomGear] = useState("");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  function addGear(item: string) {
    const cleaned = item.trim();
    if (!cleaned || gearList.includes(cleaned) || gearList.length >= 20) return;
    setGearList((prev) => [...prev, cleaned]);
  }

  function removeGear(item: string) {
    setGearList((prev) => prev.filter((g) => g !== item));
  }

  function handleAddCustomGear() {
    if (!customGear.trim()) return;
    addGear(customGear);
    setCustomGear("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const res = await updateProfileAction({
      display_name: displayName,
      username,
      bio,
      avatar_url: avatarUrls[0] ?? null,
      gear_list: gearList,
    });

    setSaving(false);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }

    if (!res.ok) {
      setFeedback({ type: "err", text: res.error ?? "프로필 저장 실패" });
      return;
    }

    if (res.data) {
      setProfile(res.data);
    }
    setEditing(false);
    setFeedback({
      type: "ok",
      text: res.demoOnly
        ? "프리뷰 화면에 반영되었습니다."
        : "프로필과 홈카페 장비 선반이 저장되었습니다!",
    });
  }

  return (
    <div className="space-y-6">
      {/* Brewer Passport Header */}
      <section className="rounded-3xl border border-border-subtle bg-surface p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {profile.avatar_url ? (
              <div className="h-16 w-16 overflow-hidden rounded-2xl border border-border-subtle bg-surface-muted shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={profile.avatar_url}
                  alt={profile.display_name}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-espresso text-xl font-bold text-amber-50">
                {profile.display_name.slice(0, 2)}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-espresso">
                  {profile.display_name}
                </h1>
                <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-[#6e6056]">
                  @{profile.username}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#6e6056]">{profile.bio}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!isSignedIn) {
                  openLoginModal();
                  return;
                }
                setEditing((v) => !v);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-background px-4 py-2 text-xs font-semibold text-espresso transition hover:bg-surface-muted"
            >
              {editing ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Pencil className="h-3.5 w-3.5" />
              )}
              {editing
                ? pick("편집 닫기", "Close Editor")
                : pick("프로필·장비 편집", "Edit Profile & Gear")}
            </button>
            <LoginTriggerButton />
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-medium ${
              feedback.type === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border border-red-200 bg-red-50 text-red-900"
            }`}
          >
            {feedback.type === "ok" && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Inline Profile & Gear Editor */}
        {editing && (
          <form
            onSubmit={handleSave}
            className="mt-6 space-y-4 rounded-2xl border border-border-subtle bg-background p-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                  {pick("프로필 사진", "Profile Photo")}
                </label>
                <ImageUploader
                  bucket="avatars"
                  value={avatarUrls}
                  onChange={setAvatarUrls}
                  maxFiles={1}
                  label={pick("아바타 변경", "Change Avatar")}
                  compact
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                    {pick("닉네임 *", "Display Name *")}
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs outline-none focus:border-caramel"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                    {pick("아이디 (@username) *", "Username (@handle) *")}
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs outline-none focus:border-caramel"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5f5248]">
                {pick("한 줄 소개", "Bio")}
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={pick(
                  "좋아하는 원두 스타일이나 추출 방식을 소개해 보세요.",
                  "Share your favorite origins or brewing style."
                )}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs outline-none focus:border-caramel"
              />
            </div>

            {/* Gear Editor */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-[#5f5248]">
                {pick("내 홈카페 장비 선반", "My Home Cafe Gear Shelf")} (
                {gearList.length}/20)
              </label>

              <div className="flex flex-wrap gap-1.5">
                {gearList.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 rounded-full bg-espresso px-3 py-1 text-xs font-medium text-amber-50"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => removeGear(item)}
                      aria-label={`${item} 제거`}
                      className="rounded-full hover:bg-white/20 p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customGear}
                  onChange={(e) => setCustomGear(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomGear();
                    }
                  }}
                  placeholder={pick(
                    "장비 직접 입력 (예: Breville Barista Express)",
                    "Add custom gear (e.g. Breville Barista Express)"
                  )}
                  className="flex-1 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs outline-none focus:border-caramel"
                />
                <button
                  type="button"
                  onClick={handleAddCustomGear}
                  className="inline-flex items-center gap-1 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-espresso hover:bg-surface-muted"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {pick("추가", "Add")}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {RECOMMENDED_GEAR.filter((g) => !gearList.includes(g)).map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => addGear(preset)}
                      className="rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-[11px] font-medium text-[#6e6056] hover:border-caramel hover:text-espresso"
                    >
                      + {preset}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-[#5f5248]"
              >
                {pick("취소", "Cancel")}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-espresso px-5 py-2 text-xs font-semibold text-amber-50 hover:bg-espresso/90 disabled:opacity-60"
              >
                {saving
                  ? pick("저장 중...", "Saving...")
                  : pick("변경 사항 저장", "Save Changes")}
              </button>
            </div>
          </form>
        )}

        {statsSlot}
      </section>

      {/* Two-Column Passport Details */}
      <div className="grid gap-5 md:grid-cols-2">
        {stampsSlot}

        {/* Home Cafe Gear Shelf */}
        <section className="rounded-3xl border border-border-subtle bg-surface p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-caramel" />
              <h2 className="text-base font-bold text-espresso">
                {pick("내 홈카페 장비 선반", "My Home Cafe Gear Shelf")}
              </h2>
            </div>
            {isSignedIn && !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="text-xs font-semibold text-caramel hover:underline"
              >
                {pick("편집", "Edit")}
              </button>
            )}
          </div>
          {profile.gear_list.length === 0 ? (
            <p className="rounded-xl bg-background p-3 text-xs text-[#7c6d63]">
              {pick(
                "아직 등록된 장비가 없습니다. 편집 버튼을 눌러 사용 중인 드리퍼·그라인더를 추가해 보세요.",
                "No gear added yet. Click Edit to add your drippers, grinders, and espresso setup."
              )}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {profile.gear_list.map((item) => (
                <span
                  key={item}
                  className="rounded-xl border border-border-subtle bg-background px-3 py-1.5 text-xs font-medium text-espresso"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Account Deletion (App Store / OAuth Compliance) */}
      {isSignedIn && (
        <section className="rounded-3xl border border-red-300/40 bg-surface p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <span className="text-xs font-bold text-espresso">
                {pick("계정 관리 및 회원 탈퇴", "Account & Deletion")}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowDeleteBox((v) => !v);
                setDeleteError(null);
              }}
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              {showDeleteBox
                ? pick("닫기", "Cancel")
                : pick("회원 탈퇴", "Delete Account")}
            </button>
          </div>

          {showDeleteBox && (
            <div className="space-y-2.5 rounded-2xl bg-red-50 p-4 text-xs text-red-900">
              <p>
                {pick(
                  "탈퇴하면 프로필, 원두 기록, 홈카페 레시피, 북마크가 모두 영구 삭제되며 복구할 수 없습니다. 계속하려면 아래에 '탈퇴' 또는 'DELETE'를 입력해 주세요.",
                  "Deleting your account permanently removes your profile, bean logs, recipes, and bookmarks. Type 'DELETE' to confirm."
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={pick("탈퇴 또는 DELETE 입력", "Type DELETE")}
                  className="flex-1 min-w-[160px] rounded-xl border border-red-300 bg-surface px-3 py-1.5 text-xs text-espresso outline-none"
                />
                <button
                  type="button"
                  disabled={
                    deletingAccount ||
                    (deleteConfirmText.trim() !== "탈퇴" &&
                      deleteConfirmText.trim().toUpperCase() !== "DELETE")
                  }
                  onClick={async () => {
                    setDeletingAccount(true);
                    setDeleteError(null);
                    const res = await deleteMyAccountAction();
                    setDeletingAccount(false);
                    if (!res.ok) {
                      setDeleteError(res.error ?? "회원 탈퇴에 실패했습니다.");
                      return;
                    }
                    router.push("/");
                    router.refresh();
                  }}
                  className="rounded-xl bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {deletingAccount
                    ? pick("처리 중...", "Deleting...")
                    : pick("영구 탈퇴 확인", "Confirm Delete")}
                </button>
              </div>
              {deleteError && (
                <p className="font-semibold text-red-600">{deleteError}</p>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
