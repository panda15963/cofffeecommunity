"use client";

import { useState } from "react";
import { CheckCircle2, Flag, X } from "lucide-react";
import {
  submitReportAction,
  type ReportTargetType,
} from "@/app/actions/reports";
import { useLoginModal } from "@/components/auth/LoginModalContext";
import { useLocale } from "@/lib/i18n/LocaleContext";

interface ReportButtonProps {
  targetType: ReportTargetType;
  targetId: string;
  label?: string;
  className?: string;
}

const REPORT_REASONS = [
  { ko: "스팸 / 상업적 광고", en: "Spam / Commercial Ads" },
  { ko: "욕설 / 비방 / 혐오 표현", en: "Abuse / Harassment" },
  { ko: "허위 위치 / 잘못된 정보", en: "False / Misleading Info" },
  { ko: "부적절한 이미지·콘텐츠", en: "Inappropriate Content" },
  { ko: "기타 사유", en: "Other" },
] as const;

export function ReportButton({
  targetType,
  targetId,
  label,
  className = "inline-flex items-center gap-1 text-[11px] text-[#8a7c71] transition hover:text-red-600",
}: ReportButtonProps) {
  const { openLoginModal } = useLoginModal();
  const { pick } = useLocale();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0].ko);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);

    const res = await submitReportAction({
      target_type: targetType,
      target_id: targetId,
      reason,
      details,
    });
    setSubmitting(false);

    if (res.requiresAuth) {
      setOpen(false);
      openLoginModal();
      return;
    }

    if (!res.ok) {
      setStatus({
        type: "err",
        text: res.error ?? pick("신고 접수에 실패했습니다.", "Failed to submit report."),
      });
      return;
    }

    setStatus({
      type: "ok",
      text: pick(
        "신고가 정상 접수되었습니다. 운영자가 검토 후 조치하겠습니다.",
        "Report submitted. Our moderators will review it promptly."
      ),
    });
    setDetails("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStatus(null);
          setOpen(true);
        }}
        title={pick("부적절한 콘텐츠 신고", "Report content")}
        className={className}
      >
        <Flag className="h-3.5 w-3.5" />
        {label !== undefined ? label : <span>{pick("신고", "Report")}</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl border border-border-subtle bg-surface p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={pick("닫기", "Close")}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#7c6d63] hover:bg-surface-muted hover:text-espresso"
            >
              <X className="h-4 w-4" />
            </button>

            <div>
              <h3 className="flex items-center gap-1.5 text-base font-bold text-espresso">
                <Flag className="h-4 w-4 text-red-600" />
                {pick("콘텐츠 신고하기", "Report Content")}
              </h3>
              <p className="mt-0.5 text-xs text-[#7c6d63]">
                {pick(
                  "커뮤니티 가이드라인 위반 사항을 알려주시면 관리자가 검토합니다.",
                  "Let us know why this content violates community guidelines."
                )}
              </p>
            </div>

            {status?.type === "ok" ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2 rounded-2xl bg-emerald-50 p-3.5 text-xs text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{status.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full rounded-xl bg-espresso py-2.5 text-xs font-semibold text-amber-50"
                >
                  {pick("확인", "Done")}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="space-y-1.5">
                  {REPORT_REASONS.map((item) => (
                    <label
                      key={item.ko}
                      className="flex cursor-pointer items-center gap-2 rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs text-espresso hover:bg-surface-muted"
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        checked={reason === item.ko}
                        onChange={() => setReason(item.ko)}
                        className="accent-caramel"
                      />
                      <span>{pick(item.ko, item.en)}</span>
                    </label>
                  ))}
                </div>

                <textarea
                  rows={2}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder={pick(
                    "추가 설명이 있다면 입력해 주세요 (선택)",
                    "Additional details (optional)"
                  )}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs outline-none focus:border-caramel"
                />

                {status?.type === "err" && (
                  <p className="text-xs text-red-600">{status.text}</p>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-xl border border-border-subtle px-3.5 py-2 text-xs font-semibold text-[#5f5248] hover:bg-surface-muted"
                  >
                    {pick("취소", "Cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {submitting
                      ? pick("접수 중...", "Submitting...")
                      : pick("신고 접수", "Submit Report")}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
