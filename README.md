# BrewAtlas — 전 세계 카페·원두·농장 지도 & 홈카페 커피 커뮤니티

네이버 카페형 커뮤니티 게시판, 개인 원두 테이스팅 노트, **전 세계 원두·농장 지도**, **전 세계 실시간 스페셜티 카페 지도**, **4탭 카페 라디오**, **원두 포인트 경제**를 웹(Next.js + PWA)과 **Android 네이티브 앱(Capacitor APK)**으로 제공하는 글로벌 스페셜티 커피 커뮤니티입니다.

- **라이브 웹 서비스**: https://cofffeecommunity.vercel.app
- **Android APK 최신 릴리스**: https://github.com/panda15963/cofffeecommunity/releases/tag/android-latest

---

## 주요 기능

### 1. 커피 커뮤니티 게시판 (`/`)
- **네이버 카페형 2단 게시판**: 카테고리별 게시판(`자유수다`, `질문/Q&A`, `원두·카페 추천`, `장비·셋업`, `추출 레시피`), 리스트/앨범 뷰 전환, 검색·정렬, 딥링크 공유(`/?post=<id>`)
- **상호작용**: 글 작성·수정·삭제, 선택형 추출 레시피 첨부, 사진 업로드(클라이언트 WebP 압축), 좋아요, 댓글, 작성자 팔로우, 팔로잉 피드, 알림 벨, 신고 기능
- **원두 포인트 커뮤니티 연동**:
  - 도움 된 게시글·레시피 작성자에게 **원두 응원 선물 (`10 원두`)**
  - 질문/Q&A 게시글 **답변 채택 보너스** (답변자 `+25 원두`, 질문자 `+5 원두`, `해결됨` 배지)
  - **이달의 바리스타 TOP 5 리더보드** (데스크톱 사이드바 + 모바일 상단 스트립)

### 2. 브루잉 도구 & 취향 추천
- **5종 추출 비율 계산기 & 브루잉 타이머**: 핫 드립 · 아이스 드립(뜨거운 물/얼음 비율 분할) · 에어로프레스 · 에스프레소 · 콜드브루 프리셋, 원두량↔목표량 양방향 자동 계산, 권장 온도·분쇄도 가이드, 단계별 알림음 스톱워치
- **3문항 내 입맛 원두 산지 추천 (Taste Matcher)**: 산미·바디·향미·추출 방식 3문항으로 커피 취향 타입과 어울리는 산지·농장 TOP 3, 권장 가공방식·로스팅을 추천하고 원클릭 원두 기록으로 연결

### 3. 원두 테이스팅 노트 (`/beans`, 로그인 전용)
- 산지·농장 연동 원두 기록, 로스팅 일자 기반 **디게싱(`D+N`) 및 잔량(g) 관리**(`-15g`, `소진` 원클릭)
- 4축 테이스팅 점수(산미·단맛·바디·밸런스), 향미 노트 태그, 가공방식·배전도 필터

### 4. 전 세계 원두 · 농장 지도 (`/bean-map`) & 전 세계 카페 지도 (`/cafe-map`)
- **원두·농장 지도**: 70개 커피 생산국 · 188개 세부 산지 · 46개 대표 실제 농장 + 실시간 OpenStreetMap 커피 농장 탐색, 수확기 캘린더 배너
- **카페 지도**: 대륙 → 245개국 → 전 세계 도시 3단계 실시간 탐색, Google Maps 위성(Hybrid) + Places API (New) 검색 (API 키 미설정 시 MapLibre WebGL 자동 폴백), 카페 리뷰, **카페 투어 컬렉션**(`/tours/[slug]` 공유 링크)

### 5. BrewAtlas 카페 라디오 (지속 재생 하단 독)
- 페이지 이동 시에도 끊기지 않는 우측 하단 1탭 제어 독 + OS 미디어 세션(잠금화면·이어폰 제어)
- **4가지 모드**: 큐레이션 카페 라디오 · 대륙→국가→장르 3단계 글로벌 라이브 라디오(`/api/radio-stations`) · YouTube 라이브 & 커스텀 URL · 오프라인 Web Audio API 카페 백색소음 믹서(빗소리·카페 공간음·벽난로)

### 6. 원두 포인트 경제 & 마이 커피 여권 (`/profile`, 로그인 전용)
- **원두 포인트 경제**: KST 기준 일일 출석체크(`+20 원두`, 3일 연속 `+15`, 7일 연속 `+50`), 5단계 브루어 등급, 6종 배지 상점(헤더 대표 배지 장착), 적립·사용 내역
- **마이 커피 여권**: 정복한 산지 스탬프, 4축 취향 레이더 차트, 3문항 취향 매처, 카페 투어 컬렉션, 소셜 계정 연동, **비밀번호 직접 변경 & 1회용 보안 복구 코드 관리**, 최하단 2단계 확인 **회원 탈퇴**

### 7. 인증 · 지역 분기 · 보안 강화
- **지역별 소셜 로그인**: 국내(`KR`) 접속 시 Google + 카카오, 해외 접속 시 Google 전용 표시 + 자동 KR/EN 언어 감지
- **소셜 회원가입 보호**: 로그인 탭에서 미가입 소셜 계정 차단, 신규 소셜 가입 시 `/onboarding`(닉네임·아이디·필수 약관 동의) 완료 강제
- **이메일·SMTP 없는 일반 가입 & 복구**: 서버 액션 기반 즉시 가입(`email_confirm: true`)과 동시에 60비트 엔트로피 **1회용 보안 복구 코드(`BREW-XXXX-XXXX-XXXX`)** 발급(`scrypt` 솔트 해시 저장, 5회 실패 시 15분 잠금, 사용 즉시 회전)
- **보안 설계**: 포인트·온보딩·복구 코드 해시를 서버 전용 `auth.users.app_metadata`에 저장, DB RLS 권한 상승 차단 트리거(`prevent_profile_role_escalation`), CSP/HSTS 보안 헤더([vercel.json](vercel.json)), SVG 업로드 차단, 외부 URL·OSM 데이터 정제, 관리자 콘솔(`/admin`)

---

## 기술 스택

- **웹 / PWA**: Next.js 16 (App Router, Turbopack, Cache Components) · React 19 · Tailwind CSS 4 · TypeScript → Vercel 배포
- **Android 앱**: Capacitor 8 (`android/`) + Android Chrome Custom Tabs 딥링크 OAuth (`com.brewatlas.app://auth/callback`) + GitHub Actions 자동 서명 APK 빌드·배포
- **백엔드 / DB / 인증 / 스토리지**: Supabase (PostgreSQL + PostGIS + Auth + Storage + RLS)
- **지도**: Google Maps Platform (Satellite Hybrid, Places API New, AdvancedMarkerElement) + MapLibre GL / OpenStreetMap 자동 폴백

---

## 프로젝트 구조

```text
.
├── app/                     # Next.js App Router 페이지, API 라우트, Server Actions, PWA/OG
│   ├── (main)/              # 커뮤니티(/), 원두(/beans), 지도(/bean-map, /cafe-map), 프로필(/profile), 관리자(/admin)
│   ├── actions/             # 커뮤니티, 원두, 카페, 경제, 온보딩, 복구 코드, 신고, 관리자 Server Actions
│   └── api/                 # 글로벌 카페, 커피 농장, 라디오 스트림 검증, APK 다운로드(/api/download-apk)
├── components/              # UI 컴포넌트 (홈카페, 브루 타이머, 취향 매처, 라디오, 경제, 인증, 지도, PWA)
├── lib/                     # Supabase 클라이언트/app_metadata, 경제 로직, 지역 감지, 보안 URL 정제, i18n, 테마
├── android/                 # Capacitor 안드로이드 네이티브 프로젝트 (com.brewatlas.app)
├── capacitor-web/           # 안드로이드 오프라인 폴백 화면
├── .github/workflows/       # GitHub Actions 자동 서명 Android APK 빌드 & Release 배포
├── scripts/                 # 전 세계 원두 산지 적재 스크립트 (seed-world-origins.mjs)
├── supabase/                # Supabase 설정 및 SQL 마이그레이션
└── docs/                    # 배포 및 모바일 가이드
```

---

## 환경변수 설정 (`.env.local`)

`.env.example`을 복사해 `.env.local`을 생성하고 값을 입력합니다.

| 변수명 | 공개 여부 | 설명 |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | 공개 | Supabase 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 공개 | Supabase Publishable / Anon 키 |
| `NEXT_PUBLIC_SITE_URL` | 공개 (선택) | 서비스 대표 도메인 (기본값: `https://cofffeecommunity.vercel.app`) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | 공개 (선택) | Google Maps / Places API 키 (미입력 시 MapLibre 폴백) |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | 공개 (선택) | Google Maps Cloud Map ID |
| `NEXT_PUBLIC_ANDROID_APK_URL` | 공개 (선택) | Android APK 커스텀 다운로드 URL (기본값: GitHub Release `android-latest`) |
| `SUPABASE_SERVICE_ROLE_KEY` | **서버 전용** | 원두 경제·복구 코드·온보딩 `app_metadata`, `/admin`, 회원 탈퇴용 Secret 키 (절대 클라이언트/Git 노출 금지) |
| `ADMIN_EMAILS` | **서버 전용** | 관리자 자동 승격 이메일 목록 (쉼표 구분) |

---

## 빠른 시작 (웹)

```powershell
npm install
copy .env.example .env.local
# .env.local에 Supabase 및 지도 키 입력
npm run dev
```

브라우저에서 `http://localhost:3000`으로 접속합니다.

## Supabase 필수 설정

1. **DB 마이그레이션 적용**: `supabase/migrations/`의 SQL(특히 `20270101132500_security_hardening_rls.sql`)을 Supabase SQL Editor 또는 `npx supabase db push --remote`로 반영합니다.
2. **원두 산지 데이터 적재**:
   ```powershell
   npm run seed:origins
   ```
3. **Authentication → URL Configuration**:
   - **Site URL**: `https://cofffeecommunity.vercel.app`
   - **Redirect URLs**:
     - `https://cofffeecommunity.vercel.app/auth/callback`
     - `https://cofffeecommunity.vercel.app/**`
     - `com.brewatlas.app://auth/callback` *(Android APK 소셜 로그인 복귀용)*
     - `http://localhost:3000/auth/callback` *(로컬 개발용)*

## Android APK 자동 빌드 & 배포

- `android/`, `capacitor.config.ts`, `capacitor-web/` 변경 후 `main` 브랜치에 푸시하면 [.github/workflows/build-android-apk.yml](.github/workflows/build-android-apk.yml)이 자동으로 서명된 `BrewAtlas.apk`를 빌드해 GitHub Release(`android-latest`)에 배포합니다.
- 웹 헤더의 `↓` 버튼은 `/api/download-apk`를 통해 공식 Android MIME 타입(`application/vnd.android.package-archive`)으로 `BrewAtlas.apk`를 바로 다운로드합니다.
- 기존 앱 위에 덮어쓰기 업데이트를 유지하려면 GitHub Repository Secrets에 `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`를 등록할 수 있습니다.
