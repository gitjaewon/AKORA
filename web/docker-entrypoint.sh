#!/bin/sh
set -e
cd /app

# 빈 DB면 저장소의 시드 데이터(법안·시행 예정 법·이슈·썸네일)로 먼저 채운다
node scripts/seed.ts import || echo "시드 가져오기 실패"

# 국회 최신 법안 받기 (네트워크가 안 되면 기존 DB로 계속)
node scripts/sync.ts || echo "국회 데이터 동기화 실패: 기존 데이터로 시작합니다."

# 시연용 검색 기록 (DEMO_SEED=1일 때만)
if [ "$DEMO_SEED" = "1" ]; then
  node scripts/seed-demo.ts
else
  node scripts/seed-demo.ts --clear >/dev/null
fi

# 곧 시행되는 법·이슈(AI 정리)는 시간이 걸리므로 서버를 띄운 뒤 뒤에서 돌리고, 6시간마다 다시 갱신
(
  while true; do
    node scripts/upcoming.ts || echo "시행 예정 법령 갱신 실패"
    node scripts/issues.ts || echo "이슈 갱신 실패"
    sleep 21600
    node scripts/sync.ts || true
  done
) &

exec npx next start -p "${PORT:-3000}"
