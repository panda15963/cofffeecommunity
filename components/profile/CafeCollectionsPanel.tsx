"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  FolderHeart,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createCafeCollectionAction,
  deleteCafeCollectionAction,
  removeCafeFromCollectionAction,
} from "@/app/actions/collections";
import { useLoginModal } from "@/components/auth/LoginModalContext";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { CafeCollection } from "@/lib/domain/types";

interface CafeCollectionsPanelProps {
  initialCollections: CafeCollection[];
}

export function CafeCollectionsPanel({
  initialCollections,
}: CafeCollectionsPanelProps) {
  const { openLoginModal } = useLoginModal();
  const { pick } = useLocale();
  const [collections, setCollections] =
    useState<CafeCollection[]>(initialCollections);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [cityTag, setCityTag] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);

    const res = await createCafeCollectionAction({
      title,
      city_tag: cityTag,
      description,
    });
    setCreating(false);

    if (res.requiresAuth) {
      openLoginModal();
      return;
    }

    if (!res.ok || !res.data) {
      setError(res.error ?? "컬렉션 생성에 실패했습니다.");
      return;
    }

    setCollections((prev) => [res.data!, ...prev]);
    setTitle("");
    setCityTag("");
    setDescription("");
    setShowCreate(false);
  }

  async function handleDelete(id: string) {
    const res = await deleteCafeCollectionAction(id);
    if (res.requiresAuth) {
      openLoginModal();
      return;
    }
    if (res.ok) {
      setCollections((prev) => prev.filter((c) => c.id !== id));
    }
  }

  async function handleRemoveCafeItem(collectionId: string, cafeId: string) {
    const res = await removeCafeFromCollectionAction(collectionId, cafeId);
    if (res.requiresAuth) {
      openLoginModal();
      return;
    }
    if (res.ok) {
      setCollections((prev) =>
        prev.map((col) =>
          col.id === collectionId
            ? {
                ...col,
                items: col.items.filter((item) => item.cafe_id !== cafeId),
              }
            : col
        )
      );
    }
  }

  function handleCopyLink(slug: string) {
    const url = `${window.location.origin}/tours/${slug}`;
    void navigator.clipboard?.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  }

  return (
    <section className="rounded-3xl border border-border-subtle bg-surface p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 text-base font-bold text-espresso">
            <FolderHeart className="h-4 w-4 text-caramel" />
            {pick("나만의 카페 투어 컬렉션", "My Cafe Tour Collections")}
          </h2>
          <p className="text-xs text-[#7c6d63]">
            {pick(
              "도쿄·성수·파리 등 테마별 카페 투어 코스를 만들어 링크로 공유해 보세요.",
              "Curate city cafe tour lists (Tokyo, Seoul, Paris...) and share them with a link."
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-caramel px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9c4c13]"
        >
          {showCreate ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showCreate
            ? pick("닫기", "Close")
            : pick("새 투어 만들기", "New Tour")}
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-caramel/25 bg-background p-4 space-y-3"
        >
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={pick(
                "투어 제목 (예: 도쿄 스페셜티 1박 2일)",
                "Tour Title (e.g. Tokyo Specialty Coffee Weekend)"
              )}
              className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs outline-none focus:border-caramel"
            />
            <input
              type="text"
              value={cityTag}
              onChange={(e) => setCityTag(e.target.value)}
              placeholder={pick(
                "도시 태그 (예: Tokyo, 성수동)",
                "City Tag (e.g. Tokyo, Seongsu)"
              )}
              className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs outline-none focus:border-caramel"
            />
          </div>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={pick(
              "투어 소개나 추천 동선을 짧게 적어주세요",
              "Brief tour overview or recommended route"
            )}
            className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs outline-none focus:border-caramel"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-espresso px-4 py-1.5 text-xs font-semibold text-amber-50 hover:bg-espresso/90 disabled:opacity-60"
            >
              {creating
                ? pick("생성 중...", "Creating...")
                : pick("투어 생성", "Create Tour")}
            </button>
          </div>
        </form>
      )}

      {collections.length === 0 ? (
        <div className="rounded-2xl bg-background p-4 text-xs text-[#7c6d63]">
          {pick("아직 만든 카페 투어 리스트가 없습니다. 새 투어를 만든 뒤 ", "No cafe tours yet. Create a tour and add your favorite spots from the ")}
          <Link href="/cafe-map" className="font-semibold text-caramel underline">
            {pick("전 세계 카페 지도", "Global Cafe Map")}
          </Link>
          {pick("에서 마음에 드는 카페를 투어에 담아보세요!", ".")}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {collections.map((col) => (
            <div
              key={col.id}
              className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-background p-4 space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-espresso">
                      {col.title}
                    </h3>
                    <div className="text-[11px] text-[#7c6d63]">
                      {col.city_tag ? `${col.city_tag} · ` : ""}
                      {pick(`카페 ${col.items.length}곳`, `${col.items.length} cafes`)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(col.id)}
                    aria-label="투어 삭제"
                    className="text-[#8a7c71] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {col.description && (
                  <p className="text-xs text-[#5f5248] line-clamp-2">
                    {col.description}
                  </p>
                )}

                {col.items.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {col.items.map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[10px] font-medium text-espresso border border-border-subtle"
                      >
                        <CountryFlag code={item.cafe.country_code} size="xs" />
                        <span className="max-w-[100px] truncate">
                          {item.cafe.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleRemoveCafeItem(col.id, item.cafe_id)
                          }
                          aria-label={`${item.cafe.name} 투어에서 제거`}
                          className="ml-0.5 text-[#8a7c71] hover:text-red-600"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 border-t border-border-subtle pt-2.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleCopyLink(col.share_slug)}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 font-semibold text-espresso hover:bg-surface-muted"
                >
                  {copiedSlug === col.share_slug ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      {pick("링크 복사됨", "Link Copied")}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      {pick("공유 링크 복사", "Copy Share Link")}
                    </>
                  )}
                </button>
                <Link
                  href={`/tours/${col.share_slug}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-espresso px-3 py-1.5 font-semibold text-amber-50 hover:bg-espresso/90"
                >
                  <ExternalLink className="h-3 w-3" />
                  {pick("열기", "Open")}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
