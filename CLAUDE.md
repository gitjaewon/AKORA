# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트

AKORA(아코라): 영원톤 출품작인 국민 참여형 법률·입법 SNS MVP. 기획서와 디자인 시안은 Notion "영원톤 — 프로젝트 홈"에 있다. 사용자와는 한국어로 소통한다.

- `web/`: 실제 앱 (Next.js 16 App Router + React 19 + Tailwind v4). 모든 작업은 여기서 한다.
- `collectors/`: 초기에 API를 시험하려고 만든 Python 프로토타입. 앱은 쓰지 않는다.

## 미리 알아야 할 것

- 10시간짜리 해커톤 과제다. 너무 무겁게 만들지 않는다.
- API가 연결되지 않은 기능은 mock 데이터를 만들어서 채운다. 어차피 시연용이다.
- 지금은 테스트 코드를 짜지 않는다. 시연이 목표다.

## 명령 (`web/`에서)

```bash
npm run dev                 # 개발 서버 http://localhost:3000
npm run build               # 프로덕션 빌드
npm run lint                # ESLint
npx tsc --noEmit            # 타입 검사 (테스트 코드는 아직 없음)
npm run sync                # 국회 법안 → data/akora.db
npm run upcoming            # 한 달 안에 시행되는 법령 (AI 검색)
npm run issues              # 뉴스 수집 + AI 정리 → 이슈 (`-- --force`: AI 정리를 모두 다시 만듦)
npm run ai:check            # Gemini 키와 모델 연결 확인
npm run seed:demo           # 인기 검색 순위용 시연 데이터 (`-- --clear`로 삭제)
npm run seed:export         # 현재 DB의 콘텐츠를 seed/로 내보냄 (DB 경로를 인자로 줄 수 있음)
npm run seed:import         # 빈 테이블만 seed/로 채움 (Docker 시작 시 자동)

docker compose up -d --build   # 시연용 실행. 시작 시 sync, 백그라운드에서 issues (6시간마다)
```

시연은 Docker로 한다. Docker와 `npm run dev`는 둘 다 3000번 포트를 쓴다. DB도 따로다. Docker는 `akora-data` 볼륨을 쓰고, 로컬은 `web/data/`를 쓴다. 컨테이너 DB를 보려면 `docker compose exec akora node -e ...`로 `/app/data/akora.db`를 연다. Git Bash에서는 경로가 바뀌지 않도록 `MSYS_NO_PATHCONV=1`을 붙인다.

## 아키텍처

**데이터 흐름**: 앱은 요청할 때 외부 API를 부르지 않는다. `scripts/`의 수집 스크립트가 SQLite에 미리 저장하고, 페이지는 DB만 읽는다.
- `scripts/sync.ts`: 열린국회정보 → `bills`. 관심 법안의 `status`가 바뀌면 `notifications`를 만든다. 가결된 법안은 `BILLINFODETAIL`에서 공포일을 확인한다.
- `scripts/upcoming.ts`: Gemini 구글 검색 연동(grounding)으로 한 달 안에 시행되는 법령을 찾아 `upcoming_laws`에 저장한다. 홈 첫 섹션과 대표 기사에 쓴다. 항목마다 근거 구간(`groundingSupports`)으로 출처를 연결하고, 출처가 없거나 시행일이 기간 밖이면 버린다. 과태료·벌칙은 검색 결과에서 확인된 경우에만 넣는다. 법제처 `LAW_OC`가 승인되면 시행일은 법제처 데이터로 바꾸는 게 맞다.
- `scripts/issues.ts`: 뉴스(네이버 키가 있으면 네이버, 없으면 구글 뉴스 RSS) → `issue_articles` → Gemini 정리 → `issues`. 법제처 `LAW_OC`가 있으면 `issue_precedents`도 채운다.

**시드 데이터**: `web/seed/`(content.json, issue-images/)는 키 없이도 화면이 채워지도록 저장소에 올린 콘텐츠 스냅숏이다. 법안, 시행 예정 법, 이슈, 기사(이슈당 30건), 썸네일이 들어 있다. 가입자·세션·댓글·투표·검색 기록은 넣지 않는다(저장소가 공개다). 컨테이너 DB에서 다시 뽑을 때는 `VACUUM INTO`로 스냅숏을 만들어 꺼낸 뒤 `seed:export <경로>`를 쓴다.

**DB**: Node 내장 `node:sqlite`를 쓰고 ORM은 없다. 스키마는 `src/lib/schema.sql`이며, 열 때마다 `CREATE TABLE IF NOT EXISTS`로 실행한다. 기존 테이블에 열을 추가할 때는 `issues.ts`의 `ai_at`처럼 `ALTER TABLE`을 try/catch로 감싼다. `src/lib/db.ts`의 `db`는 처음 쓸 때 연결하는 Proxy다. 모듈을 불러올 때 바로 열면 `next build`의 여러 작업자가 동시에 열다가 "database is locked"가 났다.

**스크립트와 앱의 코드 공유**: `scripts/*.ts`는 Node의 타입 스트리핑으로 그대로 실행하고, `src/lib`의 파일을 함께 쓴다. 그래서 스크립트가 불러오는 lib 파일(`db.ts`, `laws.ts`, `bill.ts`, `issueTopics.ts`, `ai.ts`)은 다음을 지켜야 한다.
- import에 `.ts` 확장자를 붙인다.
- `@/` 경로 별칭을 쓰지 않는다.
- `server-only`나 Next API를 불러오지 않는다.
- enum처럼 지울 수 없는 TS 문법을 쓰지 않는다.

`auth.ts`와 `queries.ts`는 앱 전용(`server-only`)이다.

**변경 처리**: 모든 변경은 `src/app/actions.ts`의 Server Actions로 하고, 변경한 뒤 `revalidatePath`를 부른다. 로그인은 이메일+scrypt 해시와 `sessions` 테이블의 세션 쿠키(`akora_session`)로 한다. 루트 레이아웃이 쿠키를 읽으므로 모든 페이지가 동적으로 렌더링된다. `next.config.ts`의 `cacheComponents`는 끄고 레이아웃에 `force-dynamic`을 둔 것도 이 때문이다.

**디자인**: 기준은 Figma "AKORA — Web MVP"의 `AKORA V2 / 메인`(노드 `110:147`)이다. 이전 시안(`67:210`)은 쓰지 않는다. 레이아웃은 상단 가로 메뉴(`NavLinks`: 입법·개정 소식 → 최근 이슈 → 주요 입법 법안 → 관심 법안. 토론 메뉴는 없앴다), 본문 폭 1200px, 각진 모서리다. 섹션 제목은 24px에 남색 2px 줄, 카드는 `#dce2ea` 테두리에 안쪽 여백 20px이며, 이 공통 조각은 `components/V2.tsx`에 있다. 법안 카드(`BillCard`)에는 투표·토론 버튼이 있다. 색상 토큰은 `globals.css`의 `@theme`에 있다(남색 `#102343`). 폰트는 Noto Sans KR, 로고는 Geist다. Figma에서 받은 아이콘과 사진은 `public/figma/`에 있다. 사진은 위치정보(EXIF)를 지우고 크기를 줄였으니, 새 사진을 넣을 때도 같은 처리를 한다.

**시민 참여**: 찬반은 가로 막대(`VoteBar`, 찬성 파랑·반대 빨강)로 보여 준다. 시연용 예시 투표 수는 `demo_votes`에 있고(`seed:demo`가 넣고 `--clear`가 지움), 실제 투표에 더해서 집계하며 화면에 "예시 데이터 포함"을 표시한다. 투표는 `votes` 테이블에 1인 1표로 저장한다. 같은 버튼을 다시 누르면 취소된다(`castVote`). 홈의 투표·의견 수는 실제 값이다. 국민청원은 공식 데이터를 연동하기 전까지 `lib/petitions.ts`의 예시(mock) 데이터를 쓰고, 화면에 "예시"라고 표시한다.

**Next.js 16**: `params`와 `searchParams`, `cookies()`는 모두 비동기다. 학습 데이터와 다른 API가 있으니 `web/AGENTS.md`대로 `node_modules/next/dist/docs/`를 먼저 확인한다.

## 콘텐츠 규칙 (법률 서비스라서 중요)

- **법안 내용을 지어내지 않는다.** 공개 API로는 법안 본문(제안이유)을 받을 수 없다. 그래서 카드의 쉬운 제목은 법안명과 상태로 만들고(`bill.ts`의 `easyTitle`), 설명은 **그 법이 다루는 분야**의 일반 설명만 쓴다(`laws.ts`의 `LAWS` 사전).
- **이슈 AI**(`scripts/issues.ts`의 `SYSTEM` 프롬프트): 특정인의 유무죄나 형량을 판단하지 않고, 실명을 쓰지 않고, 기사에 없는 사실을 만들지 않는다. 숫자나 시점 같은 세부 요건은 확실할 때만 쓴다. 관련 조문은 `issueTopics.ts`의 고정 목록 안에서만 고르고, 목록 밖 번호는 코드에서 걸러낸다. 프롬프트를 바꾸면 결과를 직접 읽고 법적 정확성을 확인한다. 예전에 "대항력은 다음 날부터"를 틀린 적이 있다.
- 인기 검색 순위는 지지율이나 여론이 아니라고 화면에 표시한다. 검색이 `MIN_SEARCHES`보다 적으면 "데이터 부족"으로 보여 준다. 시연용 검색 기록은 `user_id = 0`으로 넣어 실제 기록과 구분한다.

## 외부 API의 특이점

- **열린국회정보** (`open.assembly.go.kr/portal/openapi/<코드>`): 브라우저 User-Agent가 없으면 400이 난다. `ASSEMBLY_API_KEY`가 없으면 페이지당 5건만 오고 `pIndex`가 무시된다. 그래서 키가 없을 때 `sync.ts`는 `BILL_NAME`으로 필터를 걸어 여러 번 나눠 받는다. 주요 서비스 코드는 `TVBPMBILL11`(의안 접수목록), `nzpltgfqabtcpsmai`(처리의안), `BILLINFODETAIL`(공포일)이다.
- **법제처** (`law.go.kr/DRF`): `LAW_OC`가 필요하고, 등록한 서버 IP에서만 동작한다. 아직 승인 대기 중이다. 그전까지 시행일은 비워 두고, 판례는 검색 링크로 대신한다.
- **Gemini** (`src/lib/ai.ts`): `@google/genai`를 `apiVersion: "v1beta"`로 쓴다(`v1`은 시스템 지시문을 거부한다). `MODELS` 목록 순서대로 시도한다. 하루 한도 초과(`PerDay`)면 그 실행 동안 해당 모델을 건너뛰고, 분당 한도 초과(429)면 40초 기다렸다가 한 번 더 시도한다. 무료 등급 한도는 모델마다 따로 계산된다.
- **네이버 검색 API**: 개발자센터에서는 신규 발급이 막혔고 NAVER API HUB로 옮겨 갔다. 키가 없으면 구글 뉴스 RSS를 쓴다. RSS에는 요약이 없어서 AI는 제목만 보고 정리한다.

## 환경변수

`web/.env.local`에 둔다(gitignore 대상). Docker는 `env_file`로 실행할 때만 읽고, 이미지에는 넣지 않는다(`.dockerignore`).

| 이름 | 용도 |
| --- | --- |
| `GEMINI_API_KEY` | 이슈 AI 정리 |
| `GEMINI_MODELS` | 모델 순서 재정의 (쉼표로 구분) |
| `ASSEMBLY_API_KEY` | 국회 API 5건 제한 해제 |
| `LAW_OC` | 법제처 판례·법령 |
| `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` | 네이버 뉴스 |

`docker-compose.yml`의 `DEMO_SEED: "1"`은 시연용이다. 시연 뒤에는 `"0"`으로 바꾼다.
