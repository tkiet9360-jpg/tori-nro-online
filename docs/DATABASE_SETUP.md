# TORI database setup and connection plan

This document records the verified database requirements from the supplied original Java source and SQL dump archive. It is a preparation guide; no database has been created or imported yet.

## Required MySQL schemas

Create these eight schemas using MySQL 5.7-compatible settings and UTF-8 support:

- `ae_data`
- `ae_game`
- `ae_player`
- `ae_rank`
- `ae_lucky`
- `ae_option`
- `ae_effect`
- `ae_game2`

The supplied SQL archive contains one matching dump for each schema. The inspected set contains 54 `CREATE TABLE` statements and 93 `INSERT` statements in total. The dumps do not create the databases themselves, so each schema must exist before its corresponding SQL file is imported.

## Safe import order

1. Create the eight empty schemas.
2. Import `ae_data.sql` into `ae_data`.
3. Import `ae_game.sql` into `ae_game`.
4. Import `ae_player.sql` into `ae_player`.
5. Import `ae_rank.sql` into `ae_rank`.
6. Import `ae_lucky.sql` into `ae_lucky`.
7. Import `ae_option.sql` into `ae_option`.
8. Import `ae_effect.sql` into `ae_effect`.
9. Import `ae_game2.sql` into `ae_game2`.

Use a fresh empty database set for the first import. Do not import into a database containing unrelated tables. Keep a private backup of the SQL files.

## Java connection settings that must be externalized

The recovered `dragon.server.MySQL` class has been updated to read connection settings from environment variables. Configure these on the hosting platform:

- `DB_HOST`
- `DB_PORT` (optional; defaults to 3306)
- `DB_USER`
- `DB_PASSWORD`

The schema names remain fixed to the eight names above. Do not commit credentials into GitHub. The JDBC URL uses `jdbc:mysql://DB_HOST:DB_PORT/schema` with UTF-8 settings. The Java 8 source compiles with the original MySQL Connector/J 5.1.23 dependency; runtime compatibility must still be tested against the selected MySQL service.

## Compatibility and verification checklist

- Confirm the chosen MySQL service permits connections from the Java server.
- Confirm the original MySQL JDBC driver works with the selected Java runtime and MySQL version.
- Verify all eight schemas exist and contain their expected tables after import.
- Start the Java server and inspect logs for missing tables, SQL errors, missing resource files, or port binding failures.
- Only after the Java server starts successfully should the WebSocket gateway be pointed at its private TCP host and port 14445.

## Important limitations

- This guide does not create a database or import any SQL.
- The large `res.zip` has not been inspected internally, so required runtime asset paths are not yet confirmed.
- The browser client has not been located or built. A functioning server alone will not make the game playable in a browser.
- The existing Node.js gateway only relays binary WebSocket packets to TCP; it does not translate or implement the game protocol.
