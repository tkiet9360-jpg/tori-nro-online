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

The Java code expects all eight schemas to be available. Their existence in source code does not prove that a live database has been created, imported, or tested.

## SQL archive inspected

The separate user-supplied `SRC TORI.zip` archive was inspected on 2026-12-27. It contains eight SQL dumps at its `SRC TORI/` root:

| Dump | CREATE TABLE statements | INSERT statements |
|---|---:|---:|
| `ae_data.sql` | 33 | 78 |
| `ae_effect.sql` | 1 | 1 |
| `ae_game.sql` | 1 | 1 |
| `ae_game2.sql` | 1 | 0 |
| `ae_lucky.sql` | 1 | 1 |
| `ae_option.sql` | 1 | 1 |
| `ae_player.sql` | 15 | 11 |
| `ae_rank.sql` | 1 | 0 |
| **Total** | **54** | **93** |

These are SQL statement counts, not inserted row counts. The archive passed the ZIP integrity check. SQL files decoded as UTF-8. The SQL dumps are not committed to this repository; keep them private and do not upload raw database dumps or resource archives to the public repository.

The `ae_game2` dump creates `luyentap`. The supplied source archive's `LuyenTap.java` reads, deletes, and inserts records in this table. Its lack of initial INSERT statements is not by itself an error: the game code can populate it at runtime. Likewise, `ae_rank.sql` creates `superrank`, which `SuperRank.java` reads and rewrites; its dump has no initial INSERT statements.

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

The SQL dumps above were found in the separate `SRC TORI.zip` supplied for inspection. They are not present in the `tori-foundation` GitHub tree. The earlier resource-only archive also did not contain SQL dumps. Do not confuse the absence of SQL files in GitHub with the presence of the dumps in the later `SRC TORI.zip`.

## Java connection settings

The `dragon.server.MySQL` class reads these environment variables:

- `DB_HOST`
- `DB_PORT` (optional; defaults to `3306`)
- `DB_USER`
- `DB_PASSWORD`

Do not commit credentials into GitHub. The JDBC URL uses `jdbc:mysql://DB_HOST:DB_PORT/schema` with UTF-8 settings. The project declares MySQL Connector/J 5.1.23 and Java 8. Compatibility with a selected database service remains untested.

## Safe import and validation sequence

1. Keep the original SQL dumps private and make an untouched backup copy.
2. Create a new, dedicated MySQL instance and eight empty schemas with names matching the Java connection configuration.
3. Import each dump only into its matching schema: `ae_data.sql` to `ae_data`, and so on. Never import into unrelated or production data.
4. Review the import log for errors, then compare actual table and column definitions with every Java query/update statement.
5. Configure `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD` as deployment secrets, not source files.
6. Install the complete resource tree at `java-server/res/` without changing original asset paths.
7. Build with the project's Java 8/Maven setup, start the server on TCP port `14445`, and inspect startup logs.
8. Only after the Java server starts reliably should the WebSocket gateway and browser client be connected and tested end to end.

## Current limitations

- The eight SQL dumps have been inspected but have not been imported into a live MySQL instance.
- Full column-by-column SQL/Java compatibility has not yet been proven.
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
