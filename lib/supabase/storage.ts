"use client";

import { createSupabaseBrowserClient } from "./client";

export type StorageBucket =
  | "avatars"
  | "bean-photos"
  | "cafe-photos"
  | "homecafe-photos";

export interface UploadImageResult {
  ok: boolean;
  url?: string;
  error?: string;
  requiresAuth?: boolean;
  demoOnly?: boolean;
}

/**
 * Downscales and converts an image File to a lightweight WebP Blob in the browser
 * so phone photos (4-8MB) shrink to ~80-150KB before hitting Supabase Storage.
 */
async function compressImageToWebP(
  file: File,
  maxDimension = 1280,
  quality = 0.82
): Promise<Blob> {
  if (typeof window === "undefined") return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          resolve(blob ?? file);
        },
        "image/webp",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/heic",
  "image/heif",
]);

export async function uploadCommunityImage(
  file: File,
  bucket: StorageBucket
): Promise<UploadImageResult> {
  const mime = file.type.toLowerCase();
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
    return {
      ok: false,
      error: "JPG, PNG, WebP, GIF, AVIF 형식의 이미지 파일만 업로드할 수 있습니다.",
    };
  }

  if (file.size > 15 * 1024 * 1024) {
    return { ok: false, error: "15MB 이하의 이미지를 선택해 주세요." };
  }

  const maxDim = bucket === "avatars" ? 512 : 1280;
  const compressed = await compressImageToWebP(file, maxDim, 0.82);
  const finalContentType = ALLOWED_IMAGE_MIME_TYPES.has(
    compressed.type.toLowerCase()
  )
    ? compressed.type.toLowerCase()
    : "image/webp";

  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return {
      ok: true,
      url: URL.createObjectURL(compressed),
      demoOnly: true,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "사진을 업로드하려면 먼저 로그인해 주세요.",
    };
  }

  const ext =
    finalContentType === "image/webp"
      ? "webp"
      : finalContentType === "image/png"
        ? "png"
        : finalContentType === "image/gif"
          ? "gif"
          : "jpg";
  const uniqueId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Math.random().toString(36).slice(2)}`;
  const filePath = `${user.id}/${uniqueId}.${ext}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(filePath, compressed, {
      contentType: finalContentType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    return {
      ok: false,
      error: `업로드 실패: ${error.message}`,
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(filePath);

  return { ok: true, url: publicUrl };
}
