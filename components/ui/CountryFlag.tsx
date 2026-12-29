"use client";

import { useState } from "react";
import { Globe } from "lucide-react";

interface CountryFlagProps {
  code: string;
  name?: string;
  size?: "xs" | "sm" | "md";
  className?: string;
}

const SIZE_CLASSES: Record<"xs" | "sm" | "md", string> = {
  xs: "h-[11px] w-[15px]",
  sm: "h-[13px] w-[18px]",
  md: "h-[15px] w-[21px]",
};

export function CountryFlag({
  code,
  name,
  size = "sm",
  className = "",
}: CountryFlagProps) {
  const normalized = code.trim().toLowerCase();
  const isValidIso2 = /^[a-z]{2}$/.test(normalized);
  const [failed, setFailed] = useState(false);

  if (!isValidIso2 || failed) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center rounded-[2px] bg-black/10 px-1 text-[9px] font-bold uppercase leading-none ${className}`}
      >
        {isValidIso2 ? (
          normalized.toUpperCase()
        ) : (
          <Globe className="h-2.5 w-2.5" />
        )}
      </span>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={`https://flagcdn.com/w40/${normalized}.png`}
      srcSet={`https://flagcdn.com/w80/${normalized}.png 2x`}
      alt={name ? `${name} 국기` : `${normalized.toUpperCase()} 국기`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`inline-block shrink-0 rounded-[2px] object-cover ring-1 ring-black/10 ${SIZE_CLASSES[size]} ${className}`}
    />
  );
}
