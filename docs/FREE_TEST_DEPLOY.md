# TORI free test deployment — Enzonic MySQL + Render

This is a temporary personal test setup only. It is not production hosting.

## Prepared configuration

- Render Blueprint deploys from the separate `tori-foundation` branch.
- The container starts the original Java 8 server and the Node WebSocket gateway.
- Java listens on TCP port `14445`; the gateway exposes HTTP/WebSocket on Render's `PORT`.
- Render environment defaults are aligned to the Enzonic MySQL service: port `3306`, schema `main`, TLS enabled.
- The Java connection code uses `DB_SCHEMA=main` to direct all eight original data groups into the single schema granted by Enzonic.

## Required database state — not yet completed

The Enzonic service must be active and writable. Before deploying the game:

1. Confirm the `main` schema is empty or back it up. Do not overwrite existing tables or player data.
2. Import the eight private original SQL dumps into `main`: `ae_data.sql`, `ae_effect.sql`, `ae_game.sql`, `ae_game2.sql`, `ae_lucky.sql`, `ae_option.sql`, `ae_player.sql`, and `ae_rank.sql`.
3. Check the import log for errors and verify the expected tables exist. The dumps are MySQL 5.7 exports; compatibility with Enzonic's MySQL 8.4 service is not yet proven.
4. Keep the SQL dumps and credentials private. Never commit them to GitHub or paste passwords into chat.

The eight dumps have 54 distinct table definitions in total, so their table names do not collide in one schema. This is not proof that every SQL statement imports cleanly or that every Java query is column-compatible.

## Render setup — requires the account owner

1. In Render, create a Blueprint from `tkiet9360-jpg/tori-nro-online`.
2. Select branch `tori-foundation`, not `main`.
3. Review the service `tori-nro-test` and keep the Free plan.
4. Set these private environment values when prompted:
   - `DB_HOST`: Enzonic hostname only, without protocol or port.
   - `DB_USER`: Enzonic MySQL username.
   - `DB_PASSWORD`: Enzonic MySQL password.
5. The Blueprint sets `DB_PORT=3306`, `DB_SCHEMA=main`, and `DB_SSL=true`.
6. Deploy and inspect logs. Never share screenshots that expose the database password.

I cannot create the Render service or enter the owner's private credentials without the account owner's authenticated action.

## Verification

After Render deploys, check:

- `/health`: gateway process responds.
- `/ready`: gateway can open a TCP connection to the Java server on port `14445`.
- `wss://YOUR-SERVICE.onrender.com/game`: binary WebSocket relay.

A successful `/ready` check does not prove database correctness, account login, character selection, or gameplay.

## Free-tier limitations

- Render Free services may sleep after inactivity and take time to wake.
- The filesystem is ephemeral; player data must remain in MySQL.
- The combined Java and Node process may exceed free memory limits. If it restarts or runs out of memory, stop; do not upgrade or enable billing without explicit approval.
- This is for personal testing, not production uptime or player traffic.

## Project safety

All changes stay on `tori-foundation`. Do not modify `main`, merge pull requests, or touch KIỆT WATCH or other projects. Never commit SQL dumps, ZIP archives, database credentials, or `.env`.
