# TORI local test stack

This stack runs the original Java game server, MySQL, and the WebSocket-to-TCP gateway together. It is a **self-hosted test setup**, not a public always-on host.

## Prepare

1. Install Docker Engine and Docker Compose on a computer or VPS (an iPhone alone cannot run these containers as a persistent server).
2. Copy `.env.example` to `.env`.
3. Set a strong `MYSQL_ROOT_PASSWORD` and a private alphanumeric `DB_PASSWORD` in `.env`. The MySQL initializer validates `DB_USER` (letters, numbers, underscores) and `DB_PASSWORD` (letters and numbers only) before safely creating the eight schemas and application account. Keep `.env` private.
4. Verify the committed resource tree is present under `java-server/res/`; do not upload or extract the resource ZIP again unless a required folder is actually missing.
5. Import the eight original SQL dumps into the matching schemas before expecting accounts/game data to work. The dumps are private and are intentionally not committed to this public repository. See `../docs/DATABASE_SETUP.md`.
6. Start the stack: `docker compose up -d --build`.
7. Inspect startup: `docker compose ps` and `docker compose logs -f mysql game gateway`. The gateway health check calls `/ready`, which succeeds only when the Java server accepts a TCP connection on port 14445.

## Endpoints

- Gateway liveness: `http://YOUR_HOST:8080/health` (only confirms the Node gateway process is running).
- Game readiness: `http://YOUR_HOST:8080/ready` (confirms the gateway can reach the Java TCP port; it does not validate database contents or game login).
- WebSocket gateway: `ws://YOUR_HOST:8080/game` for private/local testing. Put an HTTPS/WSS reverse proxy in front for remote browser access.
- Game TCP port 14445 is internal to the Compose network and is not published to the public host.
- MySQL is bound to localhost only; do not expose it publicly.

## Important limitations

- A successful Java compile or a healthy TCP readiness check is not proof of successful login/gameplay.
- Empty schemas are not a playable game database. Import the matching original SQL data.
- Missing or incomplete resource folders will stop Java startup.
- The browser client remains a protocol diagnostic page; full original client rendering, login UI, movement, combat, inventory, and chat are not yet implemented or verified.
- GitHub Pages cannot host the Java process or MySQL database. This stack needs a computer/VPS that stays online.
- MySQL initialization scripts run only when the data volume is first created. If you change the init SQL after the volume has already been initialized, apply the SQL changes manually; do not delete a volume containing data unless you intend to erase it.
