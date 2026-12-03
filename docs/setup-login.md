# 로그인(카카오·구글) 설정 안내

3단계의 로그인과 승률 기록을 켜려면 아래 설정을 한 번 해 주어야 합니다.
모두 무료이고, 순서대로 하면 됩니다. 중간에 나오는 **비밀 키**는 절대 GitHub나 화면 코드에 넣지 마세요.

설정 전에도 게임은 그대로 됩니다 (로그인 버튼만 안 보이고, 모두 손님으로 플레이).

---

## 1. Supabase 프로젝트 만들기

1. https://supabase.com 에서 **Start your project** → GitHub 계정으로 가입합니다.
2. **New project**를 누르고 채웁니다.
   - Name: `yut-game`
   - Database Password: **Generate a password**를 누르고 어딘가에 저장해 둡니다
   - Region: **Northeast Asia (Seoul)**
   - Data access(보이면): **Enable Data API**는 켠 채로, **Grant API access to new tables automatically**는 끈 채로,
     **Enable RLS on new tables automatically**는 켭니다. (표 접근 허락은 2번의 SQL이 게임 서버에만 따로 해 줍니다)
3. 1~2분 기다리면 프로젝트가 만들어집니다.

## 2. 데이터베이스 표 만들기

1. 왼쪽 메뉴 **SQL Editor** → **New query**
2. 이 저장소의 `supabase/schema.sql` 내용을 전부 복사해 붙여 넣고 **Run**을 누릅니다.
3. "Success"가 나오면 됩니다. (왼쪽 **Table Editor**에 `profiles`, `game_results`가 보입니다)

## 3. 키 세 개 확인하기

왼쪽 아래 **Project Settings** → **API Keys** (또는 **API**)에서:

| 이름 | Supabase 화면에서 | 어디에 쓰나 |
|---|---|---|
| 프로젝트 주소 | Project URL (예: `https://abcd1234.supabase.co`) | 화면·서버 둘 다 |
| 공개 키 | `anon` `public` 또는 Publishable key | 화면 (공개돼도 괜찮은 키) |
| 비밀 키 | `service_role` `secret` 또는 Secret key | **서버(Render)에만**. 절대 공개 금지 |

## 4. 로그인 뒤 돌아올 주소 등록

**Authentication** → **URL Configuration**
- Site URL: `https://snowy-newyear.github.io/yut-game/`
- Redirect URLs에 두 개 추가: `https://snowy-newyear.github.io/yut-game/`, `http://localhost:5173/`

그리고 **Authentication** → **Sign In / Providers** → **Kakao**를 펼치면 보이는
**Callback URL** (`https://abcd1234.supabase.co/auth/v1/callback` 모양)을 복사해 둡니다. 카카오·구글 둘 다에 씁니다.

## 5. 카카오 로그인

1. https://developers.kakao.com → 로그인 → **내 애플리케이션** → **애플리케이션 추가하기**
   (앱 이름: 윷놀이, 회사 이름: 개인 이름 등)
2. **앱 설정 → 앱 → 플랫폼 키**에서 **REST API 키**를 엽니다.
   - 이 REST API 키가 **Client ID**입니다.
   - **카카오 로그인 리다이렉트 URI**에 4번에서 복사한 Callback URL을 넣고 저장합니다.
   - **카카오 로그인 Client Secret** 코드를 만들고(활성화 **사용함**), 이 코드가 **Client Secret**입니다.
3. **제품 설정 → 카카오 로그인 → 일반**에서 **상태**를 **ON**으로 바꿉니다.
4. **제품 설정 → 카카오 로그인 → 동의항목**에서 `닉네임(profile_nickname)`, `프로필 사진(profile_image)`을 **선택 동의**로 설정합니다.
   이메일(account_email)은 사업자 앱만 쓸 수 있으니 설정하지 않습니다. (우리는 이메일을 저장하지 않습니다)
5. Supabase로 돌아가 **Authentication → Sign In / Providers → Kakao**:
   - **Kakao Enabled** 켜기
   - Kakao Client ID = REST API 키, Kakao Client Secret = Client Secret 코드
   - **Allow users without an email** 켜기
   - **Save**

## 6. 구글 로그인

1. https://console.cloud.google.com → 위쪽에서 새 프로젝트 만들기 (이름: yut-game)
2. **API 및 서비스 → OAuth 동의 화면**: 외부(External), 앱 이름 `윷놀이`, 지원 이메일은 내 이메일 → 저장
3. **API 및 서비스 → 사용자 인증 정보 → 사용자 인증 정보 만들기 → OAuth 클라이언트 ID**
   - 애플리케이션 유형: **웹 애플리케이션**
   - 승인된 리디렉션 URI: 4번의 Callback URL
   - 만들면 나오는 **클라이언트 ID**와 **클라이언트 보안 비밀번호**를 복사합니다.
4. Supabase **Authentication → Sign In / Providers → Google**: 켜고, Client ID와 Client Secret을 넣고 **Save**

## 7. 서버(Render)에 넣기

Render의 서버 페이지 → **Environment** → **Add Environment Variable**
- `SUPABASE_URL` = 프로젝트 주소
- `SUPABASE_SERVICE_ROLE_KEY` = 비밀 키

저장하면 서버가 다시 켜지고, 기록(Logs)에 `로그인·기록: 켜짐`이 보이면 됩니다.

## 8. 화면(GitHub)에 넣기

GitHub 저장소 → **Settings → Secrets and variables → Actions → Variables** → **New repository variable**
- `VITE_SUPABASE_URL` = 프로젝트 주소
- `VITE_SUPABASE_ANON_KEY` = 공개 키

다음에 `main`에 올릴 때부터 플레이 링크에 로그인 버튼이 생깁니다.
(이 두 값이 있으면 3일마다 Supabase를 깨우는 자동 작업도 함께 동작합니다)

## 9. 내 컴퓨터에서 시험할 때

- 화면: 프로젝트 폴더에 `.env.local` 파일을 만들고 두 줄을 넣습니다 (GitHub에는 올라가지 않습니다).
  ```
  VITE_SUPABASE_URL=프로젝트 주소
  VITE_SUPABASE_ANON_KEY=공개 키
  ```
- 서버: PowerShell에서 키를 넣고 서버를 켭니다.
  ```powershell
  $env:SUPABASE_URL="프로젝트 주소"; $env:SUPABASE_SERVICE_ROLE_KEY="비밀 키"; npm run server
  ```
