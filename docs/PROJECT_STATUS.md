# TORI project status

Last verified update: 2026-12-27

## Verified source, resources, and build

- Original Java server source is present; entry point: `dragon.server.Dragon`.
- Original server TCP port: `14445`.
- The complete original resource pack is committed under `java-server/res/` on `tori-foundation`.
- GitHub Actions Java server build #21 (commit `d633931df70eea6bc7c62c286beb33bb7241c050`) completed successfully.
- All seven build steps passed, including Maven packaging, runnable JAR upload, Java server Docker image build, and WebSocket gateway Docker image build.
- The eight SQL dumps were inspected in the separate `SRC TORI.zip` archive: 54 CREATE TABLE statements and 93 INSERT statements across eight schemas. The dumps are not committed to GitHub and have not been imported into a live database.
- The Java source declares eight schemas: `ae_data`, `ae_game`, `ae_player`, `ae_rank`, `ae_lucky`, `ae_option`, `ae_effect`, and `ae_game2`.
- Browser protocol bootstrap and server-data decoders exist in `web-client/`; tests cover selected packet parsing, including map catalog, map scene, and tile lookup packets.
- Browser movement controls support touch-and-hold D-pad, keyboard arrows/WASD, and tap-to-move. The local player marker follows the predicted target, constrained to map pixel bounds; server movement uses verified `-7` packets. Regression tests cover create-character payload encoding and validation.
- Browser asset requests now derive the HTTP(S) asset origin from the configured `ws://` or `wss://` gateway URL, so images are requested from the gateway rather than incorrectly from the GitHub Pages host.
- Added a CI syntax check for the inline browser module. It exposed and fixed an incorrectly escaped WebSocket URL regex that prevented the browser module from parsing. Full gateway tests, browser protocol/data tests, inline module syntax check, and Docker image build passed in workflow run #66 on commit `5caf317928bc0bca53c1382d5b094a44ea85eb27`.
- Disconnect/reconnect now clears stale map/player/background state, stops held movement input, revokes temporary image URLs, and allows retry after a server login dialog. WebSocket callbacks are bound to their own connection so late events from an old socket cannot mutate a newer session. Workflow run #68 passed all gateway/browser checks and the Docker image build on commit `e5282f5eb066645fa0c9b49ea4b2b99a5fe4d3ce`.

- GitHub Pages browser diagnostic deployment run #21 (run attempt 4) completed successfully on `tori-foundation` at commit `e5282f5eb066645fa0c9b49ea4b2b99a5fe4d3ce`. This publishes only the static diagnostic page; it does not deploy or start MySQL, the Java server, or the WebSocket gateway.

## Not yet completed or verified

- The eight SQL dumps have not been imported into a live MySQL instance.
- Full column-by-column SQL compatibility with every Java query and update remains to be audited.
- No live database connection test has been completed.
- The Java server has not been started against the imported database and committed resource tree.
- The WebSocket gateway has not been verified against a running Java server.
- No persistent host is configured; no live Java server, MySQL database, or WebSocket endpoint is currently confirmed.
- The browser client is not yet a playable end-to-end game. Login, character creation/selection, complete original map/sprite rendering, movement, combat, inventory, and chat still require implementation and live testing.

## Required completion order

1. Select a persistent host that supports Docker, Java, MySQL, and WebSocket traffic.
2. Create a private MySQL instance and import each of the eight original SQL dumps into its matching schema.
3. Complete the SQL column/type/query audit and verify database connectivity.
4. Start the Java server with the committed resource tree; fix startup/runtime errors based on actual logs.
5. Connect and test the WebSocket gateway.
6. Implement the full browser client against the real game protocol, then test login and gameplay end to end.

## Project separation

All TORI work remains on the `tori-foundation` branch. Do not modify `main` or the separate KIỆT WATCH project. Do not commit private SQL dumps, resource archives, or database credentials.


## Latest verified browser hardening — 2026-12-27

Commit `4446cebe69dd22a73c6ebfaac65dcd10b81fe3b2` on `tori-foundation`:

- Corrected the map metadata/status markup so a literal escaped newline is no longer displayed.
- Added authenticated-session and open-WebSocket guards to directional movement and keyboard movement.
- Existing held-movement startup and disconnect cleanup are retained.
- GitHub Actions run #86, **TORI browser and gateway checks**, completed successfully.
- GitHub Actions run #39, **Publish TORI browser test page**, completed successfully.

This confirms CI and static-page publication only. It does not verify a live Java server, database, gateway-to-server connection, login, or gameplay.
