# BrewAtlas — 전 세계 카페·원두·농장 지도 & 홈카페 커뮤니티

홈카페 브루잉 레시피, 개인 원두 테이스팅 노트, **분리된 전 세계 원두·농장 지도**와 **전 세계 스페셜티 카페 지도**를 웹(Next.js + PWA)과 모바일 앱(Expo)에서 함께 운영하는 글로벌 커피 커뮤니티 프로젝트입니다.

## 주요 기능

- **홈카페 피드 (`/`)**
  - 브루잉 레시피 공유(추출 방식, 원두량, 물 온도, 추출 시간, 사진 업로드)
  - 실시간 스톱워치 및 원두량/비율 자동 계산 **브루 타이머**
  - 좋아요, 댓글, 작성자 팔로우, 팔로잉 전용 피드, 알림 벨, 콘텐츠 신고
- **원두 테이스팅 기록 (`/beans`)**
  - 산지·농장 연동 원두 기록, 로스팅 일자 기반 **디게싱(`D+N`) 및 잔량(g) 관리**(`-15g`, `소진` 원클릭)
  - 플레이버 노트 태그, 평점, 가공 방식, 배전도 필터 및 검색
- **전 세계 원두 · 농장 지도 (`/bean-map`)**
  - **70개 커피 생산국 · 188개 세부 산지 · 46개 대표 실제 농장**(에스테이트·워싱스테이션·마이크로밀) + 실시간 OSM 농장 탐색
  - 구글 위성(Hybrid) 지도 기본 제공(API 키 미설정 시 MapLibre WebGL 자동 폴백)
  - 권역 → 생산국 → 세부 산지 3단계 탐색 및 농장 위성 뷰 확대, 원클릭 원두 기록 연동
- **전 세계 카페 지도 (`/cafe-map`)**
  - 대륙 → 245개국 → 전 세계 전체 도시 3단계 실시간 탐색
  - 구글 위성 지도 + Google Places API (New) 자동완성 검색 + 지도 POI 클릭
  - 온디맨드 DB 저장, 북마크, 카페 리뷰 작성, **카페 투어 컬렉션**(`/tours/[slug]` 공유 링크)
- **마이 커피 여권 (`/profile`)**
  - 정복한 산지 스탬프, 4축(산미·단맛·바디·클린컵) **취향 레이더 차트** 및 추천 산지·농장
  - 카페 투어 컬렉션 관리, 프로필 편집, 2단계 확인 **회원 탈퇴**
- **운영 · 편의 기능**
  - **관리자 콘솔 (`/admin`)**: KPI 요약, 게시글·원두·카페·댓글·리뷰 모더레이션, 신고함 처리, 회원 권한(`user`/`admin`) 관리
  - **한국어 / 영어** 실시간 전환, **다크 / 라이트 모드**, **PWA 1클릭 설치**, 이용약관(`/terms`) 및 개인정보처리방침(`/privacy`)

## 기술 스택

- **웹 / PWA**: Next.js 16 (App Router, Turbopack, Cache Components) · React 19 · Tailwind CSS 4 · TypeScript → Vercel 배포
- **모바일 앱**: Expo (React Native + Expo Router + EAS Build) → `mobile/`
- **백엔드 / DB / 인증 / 스토리지**: Supabase (PostgreSQL + PostGIS + Auth + Storage + RLS)
- **지도**: Google Maps Platform (Satellite Hybrid, Places API New, AdvancedMarkerElement, MarkerClusterer) + MapLibre GL / OpenStreetMap 자동 폴백

## 프로젝트 구조

```text
.
├── app/                 # Next.js App Router 페이지, API 라우트, Server Actions, PWA/OG
├── components/          # UI 컴포넌트 (지도, 홈카페, 원두, 프로필, 관리자, 정책 등)
├── lib/                 # Supabase 클라이언트, 도메인 데이터, 다국어(i18n), 테마
├── mobile/              # Expo React Native 모바일 앱 및 EAS 빌드 설정
├── scripts/             # 전 세계 원두 산지 적재 스크립트 (seed-world-origins.mjs)
├── supabase/            # Supabase 설정, SQL 마이그레이션, 시드 문서
└── docs/                # Vercel 배포 및 모바일(PWA/APK/스토어) 가이드
```

## 환경변수 설정 (`.env.local`)

`.env.example`을 복사해 `.env.local`을 생성하고 값을 입력합니다.

| 변수명 | 공개 여부 | 설명 |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | 공개 | Supabase 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 공개 | Supabase Publishable / Anon 키 |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | 공개 (선택) | Google Maps / Places API 키 (미입력 시 MapLibre 폴백) |
| `SUPABASE_SERVICE_ROLE_KEY` | **서버 전용** | `/admin` 관리, 회원 탈퇴, 시드 스크립트용 Secret 키 (절대 클라이언트/Git 노출 금지) |
| `ADMIN_EMAILS` | **서버 전용** | 관리자 자동 승격 이메일 목록 (쉼표 구분) |

## 빠른 시작 (웹)

```powershell
npm install
copy .env.example .env.local
# .env.local에 Supabase 및 지도 키 입력
npm run dev
```

브라우저에서 `http://localhost:3000`으로 접속합니다.

## Supabase DB 마이그레이션 & 산지 데이터 적재

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --remote

# 전 세계 70개국 188개 커피 산지 적재
npm run seed:origins
```

세부 테이블 및 마이그레이션 내역은 [supabase/README.md](supabase/README.md)를 참고하세요.

## 모바일 앱 실행 및 빌드 (`mobile/`)

```powershell
cd mobile
npm install
npm start
```

Vercel 웹 배포, PWA 설치, 안드로이드 APK 및 앱스토어 빌드 가이드는 [docs/DEPLOY_AND_MOBILE.md](docs/DEPLOY_AND_MOBILE.md)를 참고하세요.
