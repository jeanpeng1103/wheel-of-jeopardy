#!/usr/bin/env bash
# Share Wheel of Jeopardy with teammates via a public Cloudflare tunnel.
set -euo pipefail
cd "$(dirname "$0")"

echo "Building and starting production server on port 3001..."
fuser -k 3001/tcp 2>/dev/null || true
sleep 1

npm run build
NODE_ENV=production npx tsx server/index.ts &
SERVER_PID=$!

cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
  exit 0
}
trap cleanup INT TERM

echo "Waiting for server..."
for i in $(seq 1 20); do
  if curl -sf http://localhost:3001/api/health >/dev/null; then
    break
  fi
  sleep 0.5
done

echo ""
echo "Starting public tunnel (Cloudflare)..."
echo "Share the https://*.trycloudflare.com URL with your teammates."
echo "Press Ctrl+C to stop."
echo ""

npx --yes cloudflared tunnel --url http://localhost:3001
