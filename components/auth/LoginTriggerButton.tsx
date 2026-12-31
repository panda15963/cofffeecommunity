"use client";

import { useLocale } from "@/lib/i18n/LocaleContext";
import { useLoginModal } from "./LoginModalContext";

interface LoginTriggerButtonProps {
  label?: string;
  className?: string;
}

export function LoginTriggerButton({
  label,
  className = "inline-flex items-center justify-center rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-amber-50 hover:bg-espresso/90",
}: LoginTriggerButtonProps) {
  const { user, isSignedIn, openLoginModal, signOut } = useLoginModal();
  const { pick } = useLocale();

  if (isSignedIn) {
    const accountName = user?.email?.split("@")[0];
    return (
      <button type="button" onClick={signOut} className={className}>
        {pick("로그아웃", "Sign Out")}
        {accountName ? ` (${accountName})` : ""}
      </button>
    );
  }

  return (
    <button type="button" onClick={openLoginModal} className={className}>
      {label ?? pick("내 계정 연결하기", "Connect Account")}
    </button>
  );
}
