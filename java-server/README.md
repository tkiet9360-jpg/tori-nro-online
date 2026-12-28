# TORI original Java server

This directory contains the recovered Java server source from the supplied source archive.

## Build

- Java: 8
- Build: Maven
- Entry point: `dragon.server.Dragon`
- TCP game port: `14445`

Run:

```bash
mvn -B -DskipTests package
```

The self-contained executable JAR is written to `target/tori-original-server-1.0.0-SNAPSHOT.jar`. GitHub Actions publishes it as the `tori-original-server` build artifact.

## Runtime requirements

The original server expects all eight MySQL schemas documented in `../docs/DATABASE_SETUP.md`. Set `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD` in the hosting environment. Never commit live database credentials or private SQL dumps.

The complete original resource pack is committed under `java-server/res/` on the `tori-foundation` branch and is copied into the Java Docker image at `/app/res`. The successful CI container build confirms the image can be built; it does not confirm that the server starts successfully.

## Protocol

The recovered server is the original Java TCP game server. The separate Node.js WebSocket gateway is only a transport relay; it does not translate the proprietary game protocol into a complete browser game client.

A live MySQL instance with all eight original SQL dumps imported is still required before the Java server can be runtime-tested.
