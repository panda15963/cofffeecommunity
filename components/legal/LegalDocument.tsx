"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n/LocaleContext";

interface LegalDocumentProps {
  kind: "terms" | "privacy";
}

export function LegalDocument({ kind }: LegalDocumentProps) {
  const { pick } = useLocale();

  if (kind === "terms") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
        <div className="space-y-2">
          <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-[#6e6056]">
            BrewAtlas Policy
          </span>
          <h1 className="text-2xl font-bold text-espresso">
            {pick("서비스 이용약관", "Terms of Service")}
          </h1>
          <p className="text-xs text-[#7c6d63]">
            {pick(
              "최종 업데이트: 2026년 12월 30일",
              "Last updated: December 30, 2026"
            )}
          </p>
        </div>

        <div className="rounded-3xl border border-border-subtle bg-surface p-6 sm:p-8 shadow-xs space-y-6 text-sm leading-relaxed text-[#4f433a]">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-espresso">
              {pick("1. 목적", "1. Purpose")}
            </h2>
            <p className="text-xs leading-relaxed">
              {pick(
                '본 약관은 BrewAtlas(이하 "서비스")가 제공하는 홈카페 레시피 공유, 원두 테이스팅 노트, 전 세계 원두·농장 지도, 전 세계 카페 지도 및 관련 커뮤니티 서비스의 이용 조건과 절차를 규정합니다.',
                'These Terms govern your use of BrewAtlas (the "Service"), including home-cafe recipe sharing, coffee bean tasting logs, the global coffee origin & farm atlas, the global cafe map, and related community features.'
              )}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-espresso">
              {pick(
                "2. 회원 콘텐츠 및 커뮤니티 가이드라인",
                "2. User Content & Community Guidelines"
              )}
            </h2>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>
                {pick(
                  "회원이 작성한 레시피, 원두 기록, 카페 리뷰, 사진의 저작권은 작성자 본인에게 있습니다.",
                  "You retain ownership of the recipes, bean logs, cafe reviews, and photos you post."
                )}
              </li>
              <li>
                {pick(
                  "스팸·상업적 도배, 욕설·비방, 타인의 저작권 침해, 허위 위치·리뷰 등록은 금지됩니다.",
                  "Spam, abusive or defamatory language, copyright infringement, and fabricated cafe locations or reviews are prohibited."
                )}
              </li>
              <li>
                {pick(
                  "신고 접수 또는 운영 정책 위반이 확인된 게시물·댓글·리뷰는 사전 통지 없이 삭제되거나 이용이 제한될 수 있습니다.",
                  "Posts, comments, or reviews reported and confirmed to violate these guidelines may be removed or restricted without prior notice."
                )}
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-espresso">
              {pick("3. 지도 및 외부 데이터 출처", "3. Maps & External Data Sources")}
            </h2>
            <p className="text-xs leading-relaxed">
              {pick(
                "서비스 내 카페 및 원두 농장 지도는 Google Maps Platform, OpenStreetMap 기여자 데이터 및 커뮤니티 회원 제보를 기반으로 제공됩니다. 실제 영업시간 및 방문 정보는 현지 사정에 따라 달라질 수 있습니다.",
                "Cafe and coffee farm maps are powered by Google Maps Platform, OpenStreetMap contributor data, and community submissions. Actual business hours and venue details may change locally."
              )}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-espresso">
              {pick("4. 계정 해지 및 문의", "4. Account Deletion & Contact")}
            </h2>
            <p className="text-xs leading-relaxed">
              {pick("회원은 언제든지 ", "You may delete your account at any time from your ")}
              <Link href="/profile" className="font-semibold text-caramel underline">
                {pick("마이 커피 여권", "Coffee Passport")}
              </Link>
              {pick(
                " 페이지에서 직접 회원 탈퇴를 진행할 수 있으며, 서비스 관련 문의는 ",
                " page. For inquiries, please contact "
              )}
              <a
                href="mailto:seok7521@gmail.com"
                className="font-semibold text-caramel underline"
              >
                seok7521@gmail.com
              </a>
              {pick("으로 접수해 주세요.", ".")}
            </p>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div className="space-y-2">
        <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-[#6e6056]">
          BrewAtlas Privacy Policy
        </span>
        <h1 className="text-2xl font-bold text-espresso">
          {pick("개인정보처리방침", "Privacy Policy")}
        </h1>
        <p className="text-xs text-[#7c6d63]">
          {pick(
            "최종 업데이트: 2026년 12월 30일",
            "Last updated: December 30, 2026"
          )}
        </p>
      </div>

      <div className="rounded-3xl border border-border-subtle bg-surface p-6 sm:p-8 shadow-xs space-y-6 text-sm leading-relaxed text-[#4f433a]">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-espresso">
            {pick("1. 수집하는 개인정보 항목", "1. Information We Collect")}
          </h2>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>
              <strong>
                {pick(
                  "로그인 시 (Google / Kakao / 이메일)",
                  "On Sign-In (Google / Kakao / Email)"
                )}
              </strong>
              :{" "}
              {pick(
                "이메일 주소, 닉네임(표시 이름), 프로필 이미지 URL",
                "email address, display name, and profile avatar URL"
              )}
            </li>
            <li>
              <strong>
                {pick("서비스 이용 중 생성 정보", "User-Generated Content")}
              </strong>
              :{" "}
              {pick(
                "원두 테이스팅 노트, 홈카페 레시피, 업로드 사진, 북마크, 카페 리뷰, 투어 컬렉션",
                "bean tasting logs, home-cafe recipes, uploaded photos, bookmarks, cafe reviews, and tour collections"
              )}
            </li>
            <li>
              <strong>{pick("설정 쿠키", "Preference Cookies")}</strong>:{" "}
              {pick("언어 설정(", "language preference (")}
              <code>brew_locale</code>
              {pick("), 다크/라이트 테마 설정(", "), dark/light theme (")}
              <code>brew_theme</code>
              {pick("), 인증 세션 쿠키", "), and authentication session cookies")}
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-espresso">
            {pick("2. 개인정보의 이용 목적 및 보관", "2. How We Use & Store Data")}
          </h2>
          <p className="text-xs leading-relaxed">
            {pick(
              "수집한 정보는 회원 식별, 나만의 원두 도감·카페 북마크·레시피 저장, 커뮤니티 알림 및 부적절한 콘텐츠 신고 처리 목적으로만 사용됩니다. 데이터는 Supabase(PostgreSQL) 보안 인프라에 암호화되어 저장되며, 제3자에게 판매하거나 마케팅 목적으로 제공하지 않습니다.",
              "We use collected information solely for account authentication, saving your personal bean atlas, cafe bookmarks, recipes, community notifications, and handling moderation reports. Data is stored encrypted on Supabase (PostgreSQL) infrastructure and is never sold or shared with third parties for marketing."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-espresso">
            {pick("3. 계정 탈퇴 및 개인정보 파기", "3. Account Deletion & Data Removal")}
          </h2>
          <p className="text-xs leading-relaxed">
            {pick("회원은 언제든지 ", "You can permanently delete your account at any time via ")}
            <Link href="/profile" className="font-semibold text-caramel underline">
              {pick("마이 커피 여권 > 회원 탈퇴", "Coffee Passport > Delete Account")}
            </Link>
            {pick(
              " 기능을 통해 계정을 즉시 영구 삭제할 수 있습니다. 탈퇴 시 프로필 및 회원과 연동된 데이터는 지체 없이 파기됩니다.",
              ". Upon deletion, your profile and associated personal records are removed immediately."
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-espresso">
            {pick("4. 개인정보 보호 책임자 및 문의처", "4. Data Protection Contact")}
          </h2>
          <p className="text-xs leading-relaxed">
            {pick(
              "개인정보 열람·정정·삭제 요청 및 기타 문의는 ",
              "For data access, correction, deletion requests, or privacy questions, contact "
            )}
            <a
              href="mailto:seok7521@gmail.com"
              className="font-semibold text-caramel underline"
            >
              seok7521@gmail.com
            </a>
            {pick("으로 연락해 주세요.", ".")}
          </p>
        </section>
      </div>
    </div>
  );
}
