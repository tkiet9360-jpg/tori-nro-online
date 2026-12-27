# TORI project status

Last verified update: 2026-12-27

## Recovered and verified

- Original Java server source: 144 Java files imported from the supplied source archive.
- Java entry point: `dragon.server.Dragon`.
- Original server TCP port: `14445`.
- Java 8/Maven build succeeded in an earlier GitHub Actions run; this does not establish that the server can start with a live database and resources.
- MySQL connection settings are externalized through `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD`.
- `MySQL.java` declares eight schema connection names. Source-audited table usage and missing SQL backups are documented in `docs/DATABASE_SETUP.md`.
- Browser-side protocol diagnostic and handshake code are in `web-client/`.
- Browser protocol automated tests previously passed 5/5. These tests validate packet framing/handshake behavior only, not full gameplay.
- The browser handshake parser reads the server's modified-UTF username, advertised TCP port, and connect flag from the original `-27` response.

## Still incomplete

- No SQL dump files are present in the current `tori-foundation` GitHub tree; the supplied ZIP was also checked and contained no SQL dump. No database has been created or imported.
- The exact schema/table/column inventory remains incomplete. See `docs/DATABASE_SETUP.md`.
- The resource archive has been inventoried, but the resource tree is not installed in `java-server/res/`.
- The Java server has not been started against a real database and complete resource tree.
- The WebSocket gateway has not been deployed or connected to a running Java server.
- The browser client is not playable yet. Login, character creation/selection, original map and sprite rendering, movement, combat, inventory, and chat remain to be implemented.

## Important separation

All TORI work remains on the `tori-foundation` branch. The `main` branch and the separate KIỆT WATCH project are not modified by this work.
