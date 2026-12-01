#!/usr/bin/env bash
set -euo pipefail
: "${NILO_TOOLS_DIR:?Informe o caminho das ferramentas de teste}"
export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
export VITE_FIREBASE_AUTH_EMULATOR_URL=http://127.0.0.1:9099
export PORT=3100
export NILO_API_URL=http://127.0.0.1:3100
export NODE_ENV=development
export DISABLE_HMR=true
export VITE_CLOUD_ENABLED=true
npm run server:dev >/tmp/nilo-test-server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for i in $(seq 1 60); do
  if curl -fsS "$NILO_API_URL/api/health" >/dev/null; then break; fi
  if ! kill -0 "$server" 2>/dev/null; then cat /tmp/nilo-test-server.log; exit 1; fi
  sleep 1
done
curl -fsS "$NILO_API_URL/api/health" >/dev/null
node --experimental-strip-types scripts/test-api.ts
node scripts/test-browser.mjs

if [[ "${NILO_TEST_LIVE_QUOTES:-false}" == "true" ]]; then
  node scripts/test-market.mjs
fi
