# Supabase 설정 및 마이그레이션 가이드

이 디렉터리는 BrewAtlas의 Supabase(PostgreSQL + PostGIS + Auth + Storage + RLS) 설정과 스키마 마이그레이션을 관리합니다.

## 디렉터리 구성

- `config.toml` — Supabase CLI 로컬 설정
- `migrations/` — 시간순으로 관리되는 SQL 마이그레이션 파일
- `seed.sql` — 초기 데모용 시드 데이터

> 주의: `.temp/` 폴더나 비밀 키가 담긴 `.env` 파일은 절대 Git에 커밋하지 마세요.

## 마이그레이션 목록

| 파일명 | 주요 내용 |
| --- | --- |
| `20261227134840_initial_schema.sql` | PostGIS 활성화, `profiles`, `coffee_origins`, `bean_logs`, `cafes`, `cafe_bookmarks`, `cafe_reviews`, `posts`, `post_likes`, `post_comments` 테이블, RLS 정책, Storage 버킷(`community-media`), Auth 신규 가입 트리거 |
| `20261228140000_global_scale_cafes_and_origins.sql` | 전 세계 카페·산지 확장을 위한 외부 ID/좌표 인덱스 및 공간 조회 RPC 함수(`get_cafes_in_bounds` 등) |
| `20261228140500_fix_cafes_external_unique_index.sql` | `cafes` 외부 소스(`external_source`, `external_id`) 유니크 인덱스 보정 |
| `20261228141000_grant_api_and_service_role_privileges.sql` | `anon`, `authenticated`, `service_role` API 권한(`GRANT`) 정비 |
| `20261229140000_community_features_v2.sql` | 원두 디게싱/재고 컬럼(`roasted_at`, `inventory_status`, `remaining_grams`), 카페 투어 컬렉션(`cafe_collections`, `cafe_collection_items`), 팔로우(`user_follows`), 알림(`notifications`) |
| `20261230034000_admin_role_and_moderation.sql` | `profiles.role` (`user` / `admin`) 추가, `is_admin()` 헬퍼 함수, 관리자 모더레이션 RLS 정책 |
| `20261230070000_reports_and_compliance.sql` | 콘텐츠 신고 테이블(`content_reports`) 및 사용자 신고·관리자 처리 RLS 정책 |

## 원격 프로젝트 반영 방법

프로젝트 루트(`d:\cofffeecommunity`)에서 실행합니다.

```powershell
# 1. Supabase CLI 로그인 및 프로젝트 연결
npx supabase login
npx supabase link --project-ref <project-ref>

# 2. 모든 마이그레이션을 원격 DB에 반영
npx supabase db push --remote

# 3. 전 세계 70개국 188개 커피 산지 적재 (.env.local에 SUPABASE_SERVICE_ROLE_KEY 필요)
npm run seed:origins
```

## 관리자 권한(`admin`) 관리

- `.env.local` 및 Vercel 서버 환경변수의 `ADMIN_EMAILS`에 등록된 이메일로 로그인해 `/admin`에 접속하면 자동으로 `profiles.role = 'admin'`으로 승격됩니다.
- 이후 다른 회원의 권한(`user` ↔ `admin`)은 `/admin` 대시보드의 **회원 관리** 탭이나 Supabase Table Editor(`public.profiles`)에서 변경할 수 있습니다.

## 새 마이그레이션 생성

```powershell
npx supabase migration new <migration_name>
```

자세한 CLI 명령어는 `npx supabase --help` 또는 [Supabase 공식 문서](https://supabase.com/docs/guides/local-development)를 참고하세요.
