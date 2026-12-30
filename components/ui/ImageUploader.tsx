"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { useLoginModal } from "@/components/auth/LoginModalContext";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  uploadCommunityImage,
  type StorageBucket,
} from "@/lib/supabase/storage";

interface ImageUploaderProps {
  bucket: StorageBucket;
  value: string[];
  onChange: (urls: string[]) => void;
  maxFiles?: number;
  label?: string;
  compact?: boolean;
}

export function ImageUploader({
  bucket,
  value,
  onChange,
  maxFiles = 3,
  label,
  compact = false,
}: ImageUploaderProps) {
  const { openLoginModal } = useLoginModal();
  const { pick } = useLocale();
  const resolvedLabel = label ?? pick("사진 추가", "Add Photo");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remaining = Math.max(0, maxFiles - value.length);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, remaining);
    e.target.value = "";
    if (files.length === 0) return;

    setUploading(true);
    setError(null);

    const uploaded: string[] = [];
    for (const file of files) {
      const res = await uploadCommunityImage(file, bucket);
      if (res.requiresAuth) {
        setUploading(false);
        openLoginModal();
        return;
      }
      if (!res.ok) {
        setError(res.error ?? "사진 업로드에 실패했습니다.");
        continue;
      }
      if (res.url) {
        uploaded.push(res.url);
      }
    }

    if (uploaded.length > 0) {
      onChange([...value, ...uploaded].slice(0, maxFiles));
    }
    setUploading(false);
  }

  function removeAt(idx: number) {
    onChange(value.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {value.map((url, idx) => (
          <div
            key={`${url}-${idx}`}
            className={`relative overflow-hidden rounded-xl border border-border-subtle bg-surface-muted ${
              compact ? "h-16 w-16" : "h-20 w-20"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt="업로드된 사진 미리보기"
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => removeAt(idx)}
              aria-label="사진 제거"
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}

        {remaining > 0 && (
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border-subtle bg-background text-[#7c6d63] transition hover:border-caramel hover:text-espresso disabled:opacity-60 ${
              compact ? "h-16 px-3 text-[11px]" : "h-20 px-4 text-xs"
            }`}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin text-caramel" />
            ) : (
              <ImagePlus className="h-4 w-4 text-caramel" />
            )}
            <span className="font-medium">
              {uploading
                ? pick("압축·업로드 중", "Uploading...")
                : resolvedLabel}
            </span>
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple={maxFiles > 1}
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
