#!/usr/bin/env bash
set -Eeuo pipefail

cd /app/java-server
echo "[TORI] Starting original Java game server..."
java -Xms64m -Xmx320m -XX:MaxMetaspaceSize=96m -jar /app/tori-server.jar &
GAME_PID=$!

cleanup() {
  echo "[TORI] Stopping services..."
  kill "$GAME_PID" 2>/dev/null || true
  if [[ -n "${GATEWAY_PID:-}" ]]; then kill "$GATEWAY_PID" 2>/dev/null || true; fi
  wait || true
}
trap cleanup TERM INT EXIT

echo "[TORI] Waiting for Java TCP port 14445..."
node - <<'NODE'
const net = require('node:net');
const deadline = Date.now() + 120000;
function check() {
  const s = net.createConnection({host: '127.0.0.1', port: 14445});
  s.once('connect', () => { s.destroy(); console.log('[TORI] Java TCP server is ready.'); process.exit(0); });
  s.once('error', () => {
    s.destroy();
    if (Date.now() > deadline) { console.error('[TORI] Java server did not open port 14445 within 120 seconds.'); process.exit(1); }
    setTimeout(check, 1500);
  });
}
check();
NODE

cd /app
echo "[TORI] Starting WebSocket gateway on port ${PORT:-10000}..."
node server.js &
GATEWAY_PID=$!

# Keep the container alive only while both original services are alive.
while kill -0 "$GAME_PID" 2>/dev/null && kill -0 "$GATEWAY_PID" 2>/dev/null; do
  sleep 2
done
echo "[TORI] A required service exited; stopping the test container."
exit 1
