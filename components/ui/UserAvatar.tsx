"use client";

import { useState } from "react";

interface UserAvatarProps {
  src?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
  tone?: "espresso" | "muted";
  chars?: 1 | 2;
  className?: string;
}

const SIZE_CLASSES: Record<"xs" | "sm" | "md" | "lg", string> = {
  xs: "h-5 w-5 text-[10px]",
  sm: "h-6 w-6 text-[10px]",
  md: "h-9 w-9 text-xs",
  lg: "h-16 w-16 text-xl",
};

export function UserAvatar({
  src,
  name,
  size = "md",
  tone = "muted",
  chars = 2,
  className = "",
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleanSrc = src?.trim() || null;
  const showImage = Boolean(cleanSrc) && failedSrc !== cleanSrc;
  const initial = (name.trim() || "B").slice(0, chars).toUpperCase();

  if (showImage && cleanSrc) {
    return (
      <span
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full border border-border-subtle bg-surface-muted ${SIZE_CLASSES[size]} ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cleanSrc}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(cleanSrc)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const toneClass =
    tone === "espresso"
      ? "bg-espresso text-amber-50"
      : "bg-surface-muted text-espresso";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${toneClass} ${SIZE_CLASSES[size]} ${className}`}
    >
      {initial}
    </span>
  );
}
