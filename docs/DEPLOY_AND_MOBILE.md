# BrewAtlas 배포(Vercel) · 앱 설치(PWA / APK / 스토어) 가이드

## 1. Vercel 웹 배포 & PWA 1클릭 설치 (무료 · iOS/Android/PC)

### 방법 A: GitHub 연동 배포 (가장 추천)
1. 현재 변경사항을 GitHub(`panda15963/cofffeecommunity`)에 커밋 & 푸시합니다.
2. [Vercel New Project](https://vercel.com/new)에서 `cofffeecommunity` 저장소를 Import합니다.
3. **Environment Variables**에 `.env.local`의 환경변수를 등록합니다:
   - **공개 키 (브라우저 노출 허용)**:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` *(필수 — Google Maps 위성 지도 전용)*
     - `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` *(권장 — Google Maps Cloud Map ID)*
   - **서버 전용 키 (절대 `NEXT_PUBLIC_`를 붙이지 마세요 — `/admin` 관리자·회원 탈퇴 기능에 필수)**:
     - `SUPABASE_SERVICE_ROLE_KEY`
     - `ADMIN_EMAILS` *(예: `seok7521@gmail.com`)*
4. **Deploy** 클릭 → 배포 완료!

### 방법 B: CLI로 즉시 배포
```powershell
npx vercel login
npx vercel link
npx vercel --prod
```

### 배포 후 스마트폰에 앱처럼 설치하기 (PWA / Android APK)
- **안드로이드(APK 직접 설치)**: 사이트 상단 **`앱 설치`** 버튼 클릭 → `/api/download-apk`를 통해 최신 서명된 `BrewAtlas.apk`를 바로 다운로드하여 설치합니다.
- **PC(Chrome·Edge)**: 사이트 접속 후 상단 **`앱 설치`** 버튼 클릭 → 바로 PWA 앱으로 설치됩니다.
- **아이폰(Safari)**: 사이트 접속 후 상단 **`앱 설치`** 안내대로 `공유(□↑) → 홈 화면에 추가`를 누르면 전체화면 앱으로 설치됩니다.

### 배포 직후 필수 설정 2가지
1. **Supabase Auth Redirect URL 추가**  
   https://supabase.com/dashboard/project/zdzyuqmduncxyloqznrg/auth/url-configuration  
   - **Site URL**: `https://cofffeecommunity.vercel.app`
   - **Redirect URLs**에 추가:
     - `https://cofffeecommunity.vercel.app/auth/callback`
     - `http://localhost:3000/auth/callback`
     - `com.brewatlas.app://auth/callback` *(Android Capacitor 앱 소셜 로그인 복귀용)*
2. **Google Maps API Key 도메인 허용**  
   https://console.cloud.google.com/google/maps-apis/credentials  
   - Application restrictions → Websites에 `https://cofffeecommunity.vercel.app/*`, `http://localhost:3000/*` 추가
   - API restrictions → **Maps JavaScript API**, **Places API (New)** 선택

---

## 2. 네이티브 안드로이드 APK 자동 빌드 · 배포 (Capacitor 8 + GitHub Actions)

### 2-1. GitHub Actions 자동 서명 APK 빌드 (추천)
- `main` 브랜치에 `android/`, `capacitor.config.ts`, `capacitor-web/` 변경이 푸시되거나 GitHub Actions에서 **`Build Android APK (Capacitor)`** 워크플로우를 수동 실행하면 자동으로 서명된 릴리스 APK가 빌드되어 `android-latest` 릴리스에 게시됩니다.
- 웹사이트의 `/api/download-apk`가 최신 `BrewAtlas.apk`를 바로 다운로드할 수 있도록 연결되어 있습니다.

### 2-2. 로컬에서 Android Studio / Gradle로 직접 빌드
```powershell
npx cap sync android
cd android
.\gradlew.bat assembleRelease
```
- 생성된 APK 위치: `android/app/build/outputs/apk/release/`
