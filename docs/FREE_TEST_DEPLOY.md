# Free online test deployment (Render + TiDB)

This is a temporary personal test deployment, not production hosting.

## What is already prepared

- `render.yaml` deploys one Docker web service from branch `tori-foundation` in Singapore on Render's Free plan.
- `Dockerfile.render` builds the original Java 8 server and Node WebSocket gateway into one container.
- `deploy/render-entrypoint.sh` starts Java first, waits for TCP port 14445, then starts the WebSocket gateway.
- The service exposes HTTP health at `/health`, readiness at `/ready`, and WebSocket at `/game`.
- The original resources are copied into the image from `java-server/res/`.

## Important free-tier limits

- Render Free web services have 512 MB RAM, 0.1 CPU, and 750 free instance-hours per workspace per month.
- Render spins the service down after 15 minutes without inbound traffic; waking can take about one minute.
- Render's filesystem is ephemeral. Do not store player data on the service filesystem.
- TiDB Cloud Starter provides a free MySQL-compatible quota for eligible instances (5 GiB row storage, 5 GiB columnar storage, 50 million RUs/month for the first five instances in an organization). When the quota is exhausted, connections/operations may be throttled or denied.
- This setup is for one-person testing only. No uptime, data durability, or production performance is promised.

## Step 1 — Create the free database

1. Create a TiDB Cloud account and create a **TiDB Cloud Starter, MySQL-compatible** instance.
2. Choose Singapore if offered, to keep it near the Render Singapore service.
3. In the connection details, obtain the hostname, username, and password. Use the MySQL-compatible connection settings and TLS.
4. Create the eight databases/schemas named exactly:
   - `ae_data`
   - `ae_game`
   - `ae_player`
   - `ae_rank`
   - `ae_lucky`
   - `ae_option`
   - `ae_effect`
   - `ae_game2`
5. Import the matching original SQL dump into each schema. The dumps are private and are intentionally not in this repository. Do not import into an empty schema and assume it is playable.
6. Keep the database password private. Do not paste it into chat or commit it to GitHub.

## Step 2 — Deploy the Render Blueprint

1. Sign in to Render and choose **New → Blueprint**.
2. Connect GitHub and select `tkiet9360-jpg/tori-nro-online`.
3. Select branch `tori-foundation` (do not select `main`).
4. Render should detect the root `render.yaml`. Review the service `tori-nro-test` and keep its plan set to `free`.
5. When prompted for the unsynced environment variables, enter:
   - `DB_HOST`: TiDB hostname only (no `https://`, no port).
   - `DB_USER`: TiDB MySQL username exactly as shown.
   - `DB_PASSWORD`: TiDB password.
6. Keep `DB_PORT=4000` and `DB_SSL=true` as defined in `render.yaml`.
7. Start the deployment and watch the build/deploy logs. Never share screenshots containing the database password.

## Step 3 — Verify

After Render reports the deployment is live, open:

- `https://YOUR-SERVICE.onrender.com/health` — gateway process is running.
- `https://YOUR-SERVICE.onrender.com/ready` — gateway can reach the Java TCP server.
- WebSocket endpoint: `wss://YOUR-SERVICE.onrender.com/game`.

A successful `/ready` check proves only that the Java TCP port is reachable. It does not prove account login, character selection, or gameplay. The browser client is still under development and is not yet a complete playable game.

## Troubleshooting

- If the deploy fails before the gateway starts, inspect the Java startup logs first.
- If Java reports database connection errors, re-check TiDB hostname, username, password, TLS, and schema import.
- If Java reports missing tables/columns, inspect the imported original SQL dumps; do not create guessed replacement tables.
- If Render reports out-of-memory or repeatedly restarts, the Free 512 MB instance is too small for this combined Java + Node process. Do not upgrade or add billing without the owner's explicit decision.

## Project safety

All work remains on `tori-foundation`. Do not change `main`, merge existing draft pull requests, or modify KIỆT WATCH or any other project. Never commit SQL dumps, ZIP archives, database credentials, or `.env`.
