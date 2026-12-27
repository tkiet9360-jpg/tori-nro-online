# TORI project status

Last verified update: 2026-12-27

## Verified source and assets

- Original Java server source is present in the project; entry point: `dragon.server.Dragon`.
- Original server TCP port: `14445`.
- Java 8/Maven build succeeded in an earlier GitHub Actions run; this does not establish that the server starts with a live database and complete resources.
- MySQL connection settings are externalized through `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD`.
- The Java source declares eight schemas: `ae_data`, `ae_game`, `ae_player`, `ae_rank`, `ae_lucky`, `ae_option`, `ae_effect`, and `ae_game2`.
- A separate user-supplied `SRC TORI.zip` was inspected and found to contain eight matching SQL dumps, 54 CREATE TABLE statements, and 93 INSERT statements. The dumps are not committed to GitHub. See `docs/DATABASE_SETUP.md`.
- The source archive confirms `ae_game2.luyentap` is used by `LuyenTap.java`.
- The resource archive was inventoried separately; inventory does not mean the resources are installed in the runtime directory.
- Browser protocol diagnostic/handshake code exists in `web-client/`.
- Browser protocol automated tests previously passed 5/5. These tests validate packet framing/handshake behavior only, not full gameplay.

## Not yet completed or verified

- No SQL dump has been imported into a live MySQL instance.
- Full column-by-column SQL compatibility with every Java query and update remains to be audited.
- No live database connection test has been completed.
- The Java server has not been started against the imported database and complete resource tree.
- The resource tree is not confirmed installed at `java-server/res/`.
- The WebSocket gateway has not been verified against a running Java server.
- The browser client is not yet a playable end-to-end game. Login, character creation/selection, original map and sprite rendering, movement, combat, inventory, and chat still require implementation and testing.

## Required completion order

1. Finish the SQL column/type/query audit.
2. Import the eight dumps into a private, dedicated MySQL instance and verify every import.
3. Install and validate the original resource tree without replacing assets or changing paths.
4. Build and start the Java server; fix startup/runtime errors based on actual logs.
5. Connect and test the WebSocket gateway.
6. Implement the browser client against the real game protocol, then test login and gameplay end to end.

## Project separation

All TORI work remains on the `tori-foundation` branch. Do not modify `main` or the separate KIỆT WATCH project. Do not commit private SQL dumps, resource archives, or database credentials.
