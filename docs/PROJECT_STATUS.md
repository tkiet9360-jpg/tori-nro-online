# TORI project status

Last verified update: 2026-12-27

## Recovered and verified

- Original Java server source: 144 Java files imported from the supplied `src.zip`.
- Java entry point: `dragon.server.Dragon`.
- Original server TCP port: `14445`.
- Original server source compiles and packages with Java 8 and Maven. GitHub Actions run #1 completed successfully.
- MySQL connector was adapted to read `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD` from environment variables.
- Eight original MySQL schemas and their supplied SQL dump names are documented in `docs/DATABASE_SETUP.md`.
- Browser-side protocol diagnostic and key handshake code are in `web-client/`.
- Browser protocol automated tests: 5/5 passing, including fragmented handshake, ordinary packets, legacy three-byte server packet lengths, and client packet encoding.
- The browser handshake parser now also reads the Java server's modified-UTF username, advertised TCP port, and connect flag from the original `-27` response; CI re-tested successfully.

## Still incomplete

- `imageCollision.zip` was inspected by filename listing: 161 PNG files are present. The Java loader confirms numeric filenames are per-map collision pixel images; pixel contents and full map-ID coverage remain unverified. See `docs/RESOURCE_ARCHIVE_INSPECTION.md`.
- The four `x1.zip`–`x4.zip` archives have not been inspected internally; Dropbox text extraction rejects each because it exceeds 5 MB. Their full contents are not yet installed into `java-server/res/`.
- The eight MySQL databases have not been created or imported.
- The Java server has not been started against a real database and full resource tree.
- The WebSocket gateway has not been deployed or connected to a running Java server.
- The browser client is not playable yet. Login, character creation/selection, original map and sprite rendering, movement, combat, inventory, and chat remain to be implemented.

## Important separation

All TORI work remains on the `tori-foundation` branch. The `main` branch and the separate KIỆT WATCH project are not modified by this work.
