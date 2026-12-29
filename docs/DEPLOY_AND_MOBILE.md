# BrewAtlas 배포(Vercel) · 앱 설치(PWA / APK / 스토어) 가이드

## 1. Vercel 웹 배포 & PWA 1클릭 설치 (무료 · iOS/Android/PC)

### 방법 A: GitHub 연동 배포 (가장 추천)
1. 현재 변경사항을 GitHub(`panda15963/cofffeecommunity`)에 커밋 & 푸시합니다.
2. [Vercel New Project](https://vercel.com/new)에서 `cofffeecommunity` 저장소를 Import합니다.
3. **Environment Variables**에 `.env.local`의 환경변수를 등록합니다:
   - **공개 키 (브라우저 노출 허용)**:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` *(선택 — 미입력 시 무료 MapLibre 자동 폴백)*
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

### 배포 후 스마트폰에 앱처럼 설치하기 (PWA)
- **안드로이드(Chrome) / PC(Chrome·Edge)**: 사이트 접속 후 상단 **`앱 설치`** 버튼 클릭 → 바로 홈 화면에 BrewAtlas 앱 아이콘이 설치됩니다.
- **아이폰(Safari)**: 사이트 접속 후 상단 **`앱 설치`** 안내대로 `공유(□↑) → 홈 화면에 추가`를 누르면 전체화면 앱으로 설치됩니다.

### 배포 직후 필수 설정 2가지
1. **Supabase Auth Redirect URL 추가**  
   https://supabase.com/dashboard/project/zdzyuqmduncxyloqznrg/auth/url-configuration  
   - **Site URL**: `https://<발급된-vercel-도메인>`
   - **Redirect URLs**에 추가:
     - `https://<발급된-vercel-도메인>/auth/callback`
     - `http://localhost:3000/auth/callback`
     - `brewatlas://auth/callback` *(Expo 모바일 앱용)*
2. **Google Maps API Key 도메인 허용 (사용 시)**  
   https://console.cloud.google.com/google/maps-apis/credentials  
   - Application restrictions → Websites에 `https://<발급된-vercel-도메인>/*` 추가

---

## 2. 네이티브 안드로이드 APK / 앱스토어 설치 파일 빌드 (`mobile/` Expo EAS)

### 2-1. 개발 중 스마트폰에서 즉시 미리보기 (Expo Go)
```powershell
cd mobile
npm start
# 같은 Wi-Fi가 아닐 때: npx expo start --tunnel
```

### 2-2. 안드로이드 `.apk` 설치 파일 직접 만들기 (무료 · 스토어 불필요)
```powershell
cd mobile
npx eas-cli login
npm run build:apk
```
- Expo 무료 클라우드 서버가 약 5~10분 뒤 `.apk` 다운로드 링크 & QR 코드를 생성합니다.
- 안드로이드 스마트폰으로 링크/QR을 열어 APK를 바로 설치할 수 있습니다.

### 2-3. Google Play Store / Apple App Store 정식 출시용 빌드
```powershell
cd mobile
npm run build:android   # Google Play 제출용 .aab
npm run build:ios       # Apple App Store 제출용 .ipa (Apple 개발자 계정 필요)
```
