# TORI database setup and connection plan

Last source audit: 2026-12-27. This document distinguishes files committed to GitHub from the separate source archive supplied for inspection.

## Eight database schemas

`java-server/src/dragon/server/MySQL.java` declares these schema connections:

- `ae_data` — `createData1()`
- `ae_game` — `createData2()`
- `ae_player` — `createData3()`
- `ae_rank` — `createData4()`
- `ae_lucky` — `createData5()`
- `ae_option` — `createData6()`
- `ae_effect` — `createData7()`
- `ae_game2` — `createData8()`

The Java code normally expects all eight schemas to be available. For providers that grant access to only one schema, `DB_SCHEMA` can override the target schema for all eight connection groups. The eight supplied dumps were audited: 54 table names are unique across all eight files (no duplicate table names), and the dumps contain no `CREATE DATABASE`, `DROP TABLE`, triggers, procedures, or foreign-key declarations. Therefore, importing all eight dumps into one empty schema such as `main` is structurally viable at the table-name level. This does not replace a full MySQL 8.4 import test or a column/query compatibility audit.

## SQL dump availability — rechecked 2026-12-27

The Dropbox archive `20261227-220757.zip` was inspected on 2026-12-27. It contains all eight required SQL dumps, each with a matching database name. The files are available in the supplied Dropbox archive, but are **not committed to this Git repository**. The dumps identify themselves as phpMyAdmin exports generated on 2024-08-15 against MySQL 5.7.17.

Verified archive contents:

| SQL file / schema | `CREATE TABLE` statements |
|---|---:|
| `ae_data.sql` / `ae_data` | 33 |
| `ae_effect.sql` / `ae_effect` | 1 |
| `ae_game.sql` / `ae_game` | 1 |
| `ae_game2.sql` / `ae_game2` | 1 |
| `ae_lucky.sql` / `ae_lucky` | 1 |
| `ae_option.sql` / `ae_option` | 1 |
| `ae_player.sql` / `ae_player` | 15 |
| `ae_rank.sql` / `ae_rank` | 1 |

Total: **54 table definitions and 93 `INSERT INTO` statements** across the eight files. These are statement counts, not row counts and not proof that an import succeeds.

The archive also contains a `password` column in its account data. Keep the SQL dumps private; do not commit them to GitHub, publish them, or paste credentials into chat.

The eight filenames are:

- `ae_data.sql`
- `ae_effect.sql`
- `ae_game.sql`
- `ae_game2.sql`
- `ae_lucky.sql`
- `ae_option.sql`
- `ae_player.sql`
- `ae_rank.sql`

Do not create empty placeholder SQL files or commit database credentials. Use the original eight files from the inspected Dropbox archive for a private test import.

## Source-to-schema checks completed

- `ae_data`: the 33 table names in the dump correspond to the static game-data tables loaded by `GameData.java` in the reviewed source, including `exps`, `maptemplate`, `npctemplate`, `mobtemplate`, `skill`, `skilltemplate`, `itemoptiontemplate`, `itemtemplate`, `shop`, `flags`, `monkeys`, `head`, `caption`, `task`, `bagimage`, `chartemplate`, `radatemplate`, `dartinfo`, `arrow`, `effectcharpaint`, `smallimage`, `part`, `skillpaint`, `archivement`, `effectdata`, `mobdata`, `bgitem`, `fhead`, `taskeveryday`, `taskclaneveryday`, and `taskdanhhieu`.
- `ae_game`: `users` is used for account login and account-state updates.
- `ae_player`: reviewed code uses player-state tables including `duahaus`, `arritembags`, `arritemboxs`, `arritemmores`, `magictrees`, `arrfriends`, `arramus`, `petzs`, `arrtasks`, `arrtexttime`, `clan`, `rank`, `giftcode`, and `arrkygui`. The dump also contains `arrays`; its complete call-site/column audit remains outstanding.
- `ae_option`: `options` is read during login/server initialization and updated for character state.
- `ae_effect`: `effchar` stores character effect data.
- `ae_lucky`: `listwin` is read and rewritten by `LuckyRoundNew.java`.
- `ae_rank`: `superrank` is read and rewritten by `SuperRank.java`.
- `ae_game2`: `luyentap` is read and rewritten by `LuyenTap.java`.

This is a source-to-table-name audit, not a complete column-by-column compatibility proof. The full Java project still needs a systematic SQL placeholder, column, type, index, and foreign-key review before production use.

## Repository availability

The SQL dumps above were verified in the separate Dropbox archive `20261227-220757.zip`. They are not present in the `tori-foundation` GitHub tree. The earlier resource-only archive did not contain SQL dumps; the later Dropbox archive does. Keep this distinction clear.

## Java connection settings

The `dragon.server.MySQL` class reads these environment variables:

- `DB_HOST`
- `DB_PORT` (optional; defaults to `3306`)
- `DB_USER`
- `DB_PASSWORD`
- `DB_SCHEMA` (optional; when set, all eight connection groups use this one schema instead of their original schema names)
- `DB_SSL` (optional; set `true` when the provider requires TLS)

For the Enzonic single-schema service, the intended settings are `DB_SCHEMA=main` and `DB_SSL=true`. Do not commit credentials into GitHub. The JDBC URL uses `jdbc:mysql://DB_HOST:DB_PORT/schema` with UTF-8 settings and Connector/J SSL options. The project declares MySQL Connector/J 5.1.23 and Java 8. Compatibility with MySQL 8.4 and the provider's TLS configuration remains untested.

## Safe import and validation sequence

1. Keep the original SQL dumps private and make an untouched backup copy.
2. Use a new, empty test database. If the provider permits only one schema, use that schema (for Enzonic, `main`) and set `DB_SCHEMA=main`; otherwise retain the eight original schemas.
3. Import all eight original dumps into the selected schema. The audited table names do not collide. Do not run the imports over existing game data; back up first and confirm the target is empty.
4. Review the import log for errors, then compare actual table and column definitions with every Java query/update statement.
5. Configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_SCHEMA`, and `DB_SSL` as deployment secrets/environment variables, not source files.
6. Install the complete resource tree at `java-server/res/` without changing original asset paths.
7. Build with the project's Java 8/Maven setup, start the server on TCP port `14445`, and inspect startup logs.
8. Only after the Java server starts reliably should the WebSocket gateway and browser client be connected and tested end to end.

## Current limitations

- The eight SQL dumps have been inspected; all 54 table names are unique across the files. They have not been imported into a live MySQL instance.
- Full column-by-column SQL/Java compatibility has not yet been proven, and MySQL 8.4 compatibility remains untested.
- No live database connection or server startup test has been completed.
- The complete resource tree is now committed under `java-server/res/` on `tori-foundation`; the Java Docker image build passed in Actions run #21.
- The WebSocket gateway and browser client are not yet verified as a playable end-to-end game.

## Docker Compose import helper

The deployment branch now includes a guarded first-initialization importer:

- Put the eight original files named above in the local `deploy/mysql/dumps/` folder.
- Keep that folder private; do not commit the SQL dumps.
- `docker-compose.yml` mounts it read-only at `/opt/tori-sql`.
- MySQL initialization first creates the eight schemas, then `02-import-original-dumps.sh` verifies that all eight non-empty files exist and imports each file into the schema with the matching name.
- If even one dump is missing, initialization stops with an explicit error instead of leaving apparently-ready empty schemas.
- MySQL's official image runs initialization scripts only when its data directory is empty. If the named Docker volume already contains a database, adding dumps later will not automatically import them. Back up existing data before intentionally recreating a test volume.

This helper is prepared in GitHub; the original SQL dumps are still not present in the repository and no live import has been performed.
