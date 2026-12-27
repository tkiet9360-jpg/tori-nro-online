# TORI database setup and connection plan

Last source audit: 2026-12-27. This document distinguishes database names declared in Java from SQL dump files actually present in GitHub.

## Verified database names

`java-server/src/dragon/server/MySQL.java` declares these eight schema connections:

- `ae_data` — `createData1()`
- `ae_game` — `createData2()`
- `ae_player` — `createData3()`
- `ae_rank` — `createData4()`
- `ae_lucky` — `createData5()`
- `ae_option` — `createData6()`
- `ae_effect` — `createData7()`
- `ae_game2` — `createData8()`

The existence of these connection methods does not prove that the schemas have been created or populated. A source review confirmed these call sites and table uses so far:

- `ae_data`: `GameData.java` loads game definitions including `exps`, `maptemplate`, `npctemplate`, `mobtemplate`, `skill`, `skilltemplate`, `itemtemplate`, `shop`, `task`, `chartemplate`, `radatemplate`, `smallimage`, `part`, `skillpaint`, and other static game-data tables.
- `ae_game`: `Controller.java` queries `users` during login.
- `ae_player`: player records and related tables are queried/updated, including `duahaus`, `arritembags`, `arritemboxs`, `arritemmores`, `magictrees`, `arrfriends`, `arramus`, `petzs`, `arrtasks`, `arrtexttime`, `clan`, `rank`, `giftcode`, and `arrkygui`.
- `ae_lucky`: `LuckyRoundNew.java` reads and writes `listwin`.
- `ae_option`: login/character creation and server initialization use `options`.
- `ae_effect`: login and character state use `effchar`.
- `ae_rank`: `SuperRank.java` reads, deletes, and inserts rows in `superrank`. The insert statement references `playerId`, `cName`, `charID`, `rank`, `cgender`, `cPower`, `headID`, `bodyID`, `legID`, `bag`, `headICON`, `cHPfull`, `cMPfull`, `cDamfull`, `cDeffull`, `cCriticalfull`, `cDefPercentfull`, `cMissPercentfull`, `suckHPGoc`, `suckKIGoc`, `skills`, and `ngoc`.

`ae_game2` is declared by `createData8()`, but no call site has been confirmed in the source files reviewed so far. Do not infer its tables from the schema name. This table list is a partial source-derived inventory, not a complete schema definition. A full table/column inventory still requires reviewing every SQL statement and the original schema definitions.

## SQL dump availability — important

**No SQL dump files are currently present in the `tori-foundation` GitHub branch.** The recursive repository tree contains no `.sql`, `.sql.gz`, `.dump`, or `.bak` files. The supplied resource ZIP was also inspected separately and did not contain database dumps.

An earlier version of this document claimed that eight matching SQL dumps, 54 `CREATE TABLE` statements, and 93 `INSERT` statements had been supplied. That claim is not supported by the files currently available and has been removed. Do not create empty or fabricated tables and treat them as recovered original data.

## Java connection settings

The `dragon.server.MySQL` class reads these environment variables:

- `DB_HOST`
- `DB_PORT` (optional; defaults to `3306`)
- `DB_USER`
- `DB_PASSWORD`

Do not commit credentials into GitHub. The JDBC URL uses `jdbc:mysql://DB_HOST:DB_PORT/schema` with UTF-8 settings. The project declares MySQL Connector/J 5.1.23 and Java 8; runtime compatibility with the selected database service remains untested.

## Safe next steps

1. Locate the original SQL exports or an accessible original MySQL server. Check the source project, hosting backup, old computer, or the person who supplied the game files.
2. If the original database is still running and you have authorized access, create private logical backups with `mysqldump`. MySQL documents that dumps contain SQL statements for recreating database objects and data; restore them with the `mysql` client. See the [MySQL dump documentation](https://dev.mysql.com/doc/refman/8.0/en/mysqldump.html).
3. Inspect the dump files and confirm their schema/table names before importing. Use a fresh, private database instance; never import into unrelated production data.
4. Verify all required tables and columns against the Java queries.
5. Only after database import and resource installation should the Java server be started and tested on TCP port `14445`.

## Current limitations

- No original SQL schema/data backup is currently available in this repository or the inspected ZIP.
- No database has been created or imported.
- The Java server has not been started against a real database and complete resource tree.
- The WebSocket gateway is a binary relay; it does not implement game rules or a playable browser client.
