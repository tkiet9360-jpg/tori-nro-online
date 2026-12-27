# TORI original Java server

This directory contains the recovered Java server source from the supplied `src.zip`.

## Build

- Java: 8
- Build: Maven
- Entry point: `dragon.server.Dragon`
- TCP game port: `14445`
- Dependencies are declared in `pom.xml`.

Run:

```bash
mvn -B -DskipTests package
```

The packaged executable JAR is written to `target/tori-original-server-1.0.0-SNAPSHOT.jar` (the shaded artifact may be named with Maven's `-shaded` classifier depending on plugin output).

## Runtime requirements

The original server expects all eight MySQL schemas documented in `../docs/DATABASE_SETUP.md`. Set `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD` in the hosting environment. Never commit live database credentials.

The original game resource archive has not yet been installed into this directory. The server's initialization reads resource files from disk, so a successful Java compilation does **not** mean the game can start or that a browser client exists.

## Protocol

The recovered server is the original Java TCP game server. The separate Node.js WebSocket gateway is only a transport relay; it does not translate the proprietary game protocol into a browser client protocol.
