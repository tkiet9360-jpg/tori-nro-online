# TORI local infrastructure

This compose stack creates the eight empty TORI schemas and builds the binary WebSocket gateway. It does not import the private SQL dumps, install the resource ZIP, or start the Java game server.

## Prepare
1. Copy `.env.example` to `.env` and set strong unique passwords.
2. Before the first start, change `CHANGE_THIS_TORI_DB_PASSWORD` in `deploy/mysql/init/01-schemas.sql` to the same strong password used for `DB_PASSWORD`.
3. Start MySQL: `docker compose up -d mysql`.
4. Import the eight private SQL dumps into their matching schemas; see `docs/DATABASE_SETUP.md`. Keep dumps off public GitHub.
5. Install the resource archive locally at `java-server/res/`: `python3 tools/install_tori_resources.py /path/to/20261227-062257.zip`.
6. Build and run Java server with Java 8/Maven using DB_HOST=127.0.0.1, DB_PORT=3306, DB_USER=tori and DB_PASSWORD from step 2.
7. Only after the Java TCP server listens on 14445, start the gateway: `docker compose up -d --build gateway`.

The gateway container targets the Java server on the host at port 14445. It also serves read-only original resources from `java-server/res/` at `/assets/<resource-path>` (for example `/assets/x1/bg/1.png`). Set `TORI_RES_DIR` if resources are stored elsewhere. Requests are limited to files inside that directory; directory listings and writes are not supported. Put a TLS reverse proxy in front of port 8080 for remote browser access. Do not expose MySQL publicly.

## Current limitations
Empty schemas are not a functioning game database. The private SQL dumps and resource ZIP are not in this repository. The browser page is still a protocol diagnostic page; original client rendering and complete end-to-end login/gameplay have not been implemented or verified.
