"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { deleteMyAccountAction } from "@/app/actions/account";
import { useLocale } from "@/lib/i18n/LocaleContext";

export function AccountDeletionCard() {
  const router = useRouter();
  const { pick } = useLocale();

  const [showDeleteBox, setShowDeleteBox] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  return (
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
  );
}
