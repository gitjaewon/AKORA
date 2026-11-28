# AKORA 아코라 (MVP)

세상의 변화를 읽는 광장. 국민 참여형 법률·입법 SNS의 시연용 웹 앱.

## Docker로 실행 (권장)

```bash
docker compose up -d --build   # http://localhost:3000
docker compose logs -f         # 로그
docker compose down            # 중지 (가입자·댓글 데이터는 akora-data 볼륨에 남음)
docker compose down -v         # 중지 + 데이터까지 삭제
```

컨테이너가 시작될 때마다 국회 최신 법안을 받아 온다. `docker-compose.yml`의 `DEMO_SEED: "1"`은
인기 검색 순위에 시연용 가짜 검색 기록을 넣는다. 시연 뒤에는 `"0"`으로 바꾸고 `docker compose up -d`.

## 로컬 개발

```bash
npm install
npm run sync        # 국회 열린국회정보에서 법안을 받아 data/akora.db에 저장
npm run dev         # http://localhost:3000
```

시연 전에 인기 검색 순위를 채우려면 `npm run seed:demo`를 실행합니다(시연용 가짜 검색 기록).
시연 뒤에는 `npm run seed:demo -- --clear`로 지웁니다.

## 환경변수 (`.env.local`)

| 이름 | 용도 |
| --- | --- |
| `ASSEMBLY_API_KEY` | 열린국회정보 인증키. 없으면 요청당 5건만 받음 |
| `GEMINI_API_KEY` | 이슈 AI 정리 (Gemini, 무료 등급). 확인: `npm run ai:check` |
| `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` | 이슈용 뉴스 검색 (네이버 검색 API) |
| `LAW_OC` | 법제처 판례·법령 (승인 후). 없으면 판례는 검색 링크로 대체 |

이슈 수집: `npm run issues` (Docker에서는 시작 시 + 6시간마다 자동)

## 데이터 출처와 한계

- 법안 목록·진행 단계·공포일: 국회 열린국회정보 (`TVBPMBILL11`, `nzpltgfqabtcpsmai`, `BILLINFODETAIL`)
- 카드의 쉬운 제목은 법안명과 진행 상태로 만들고, 설명은 **그 법이 다루는 분야**를 설명한다(`src/lib/laws.ts`).
  법안 본문을 받기 전까지 개별 법안의 내용은 지어내지 않는다.
- 시행일은 법제처 국가법령정보 API(OC 승인 대기) 연동 후 표시.

## 구조

- `scripts/sync.ts` 국회 데이터 동기화, 관심 법안 상태 변경 시 알림 생성
- `src/lib/` DB(node:sqlite), 로그인(scrypt + 세션 쿠키), 조회 쿼리, 법 사전
- `src/app/` 홈 피드, 법안 상세, 검색, 인기 검색 순위, 토론, 알림, 관심 분야, 가입/로그인
