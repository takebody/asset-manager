# Asset Manager

월별 자산·배당 기록 서비스 (1인용). 요구사항은 [PRD.md](PRD.md) 참고.

스택: Next.js 15 (App Router) · Supabase (Postgres + Auth + RLS) · Tailwind CSS v4 · Vercel

## 진행 상황

- [x] **M1** 프로젝트 세팅, 매직링크 로그인(단일 이메일 화이트리스트), 계좌·자산 CRUD
- [ ] M2 월간 입력 화면, 이월 로직, 배당·이자 입력
- [ ] M3 시세·환율 자동 조회, Cron
- [ ] M4 대시보드 차트
- [ ] M5 알림 이메일, 내보내기

## 로컬 실행 준비

1. **Supabase 프로젝트 생성**: https://supabase.com 에서 새 프로젝트 생성 (리전: Northeast Asia (Seoul) 권장)
2. **스키마 적용**: 대시보드 > SQL Editor 에서 아래 파일을 **순서대로** 붙여넣고 실행
   - [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql) — 테이블, RLS
   - [supabase/migrations/0002_grants.sql](supabase/migrations/0002_grants.sql) — 로그인 사용자 테이블 권한 (빠뜨리면 저장 시 `permission denied for table` 오류)
3. **사용자 만들기**: Authentication > Users > Add user 에서 본인 이메일로 사용자 생성
   - 앱은 `shouldCreateUser: false` 로 로그인하므로 여기서 만든 사용자만 로그인할 수 있습니다.
   - Authentication > Sign In / Providers 에서 "Allow new users to sign up" 을 꺼두면 더 안전합니다.
4. **리다이렉트 URL 등록**: Authentication > URL Configuration
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/auth/callback` (배포 후 Vercel 도메인도 추가)
   - **메일 템플릿 변경 (권장)**: Authentication > Emails > **Magic Link** 템플릿의 링크를 아래로 바꿉니다.

     ```html
     <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">로그인</a>
     ```

     기본 템플릿(`{{ .ConfirmationURL }}`)은 **링크를 요청한 브라우저에서만** 로그인됩니다. 위처럼 바꾸면 메일 앱이 다른 브라우저로 열어도 동작하고, "로그인 계속" 버튼을 한 번 눌러야 하므로 사내 메일 보안 스캐너가 링크를 미리 열어 소모하는 것도 막습니다. Site URL 이 접속 주소(`http://localhost:3000`)와 같아야 합니다.
5. **환경변수**: `.env.example` 을 `.env.local` 로 복사하고 값을 채웁니다 (Project Settings > API 의 URL, anon key).
6. 실행:

   ```
   npm install
   npm run dev
   ```

### 문제 해결

- 환경변수가 없으면 모든 페이지가 "환경 설정이 필요합니다" 안내로 바뀝니다. `.env.local` 을 채운 뒤 서버를 재시작하세요.
- `missing required error components, refreshing...` 나 `ENOENT ... .next/server/...` 가 나오면 `.next` 캐시가 깨진 것입니다. 서버를 끄고 `.next` 폴더를 지운 뒤 다시 `npm run dev` 하세요.
- `npm run dev` 는 [scripts/dev-lock.mjs](scripts/dev-lock.mjs) 로 실행되며, **이미 dev 서버가 떠 있으면 두 번째 실행과 `npm run build` 를 막습니다** (`.next` 가 깨지는 주원인). 포트는 3000 고정이고, 바꾸려면 `PORT` 환경변수를 쓰세요.
- 서버를 강제 종료해 `.dev-server.lock` 이 남아도, 해당 PID가 살아 있지 않으면 다음 실행 때 자동으로 정리됩니다.

## 구조

```
src/
  middleware.ts              세션 갱신 + 미로그인/비허용 이메일 → /login
  lib/
    env.ts                   환경변수, ALLOWED_EMAIL 검사
    supabase/server.ts       서버용 Supabase 클라이언트
    queries.ts               자산 + 현재 수량/최근 금액 조회
    types.ts, month.ts       타입, KST 월·포맷 유틸
  app/
    login/                   매직링크 로그인
    auth/callback/           code → 세션 교환
    (app)/                   로그인 후 영역 (헤더 네비게이션)
      page.tsx               대시보드 (M1은 카테고리별 개수만)
      accounts/              계좌 CRUD
      assets/                자산 등록·목록·상세(수정/보관/삭제)
supabase/migrations/         DB 스키마 + RLS
```

## 데이터 규칙 (M1)

- 주식 자산 등록·수량 수정 → `holding_changes` 에 **이번 달(KST)** 기준으로 기록 (같은 달 재수정 시 덮어씀)
- 수동 자산(예금·연금·부동산) 등록·금액 수정 → `monthly_values` 에 이번 달 `MANUAL` 값으로 기록
- 계좌 삭제 시 연결된 자산은 "계좌 없음"으로 남음
