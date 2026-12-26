# TORI NRO — verified project status

This repository is a separate project from KIỆT WATCH.

## Confirmed from the supplied original files

- The source archive contains Java server code under `src/dragon/server` and `src/dragon/t`.
- `dragon.server.Dragon` is the server entry point. Its startup sequence initializes game data, image data, maps, NPCs, events, and then calls `Server.start(14445)`.
- The Java server listens for the original game's TCP protocol on port `14445`.
- `dragon.server.MySQL` opens eight MySQL schemas: `ae_data`, `ae_game`, `ae_player`, `ae_rank`, `ae_lucky`, `ae_option`, `ae_effect`, and `ae_game2`.
- The supplied SQL archive contains matching dumps for those eight schemas. The inspected dumps contain 54 table definitions and 93 insert statements in total.
- The current Node service in this repository is only a binary WebSocket-to-TCP relay. It is not the Java game server and is not a browser game client.

## Current blockers

1. The original Java server has not yet been built or run in this environment.
2. The large resource/client archive still needs a complete file-list inspection; its contents must not be assumed from its filename or size.
3. The browser client does not yet exist in this repository. A browser client must implement the original packet protocol, asset loading, rendering, input, and game UI.
4. The original server's MySQL configuration currently uses hard-coded local connection settings. It must be changed to environment-based configuration before deployment.
5. A host must support a persistent Java process, MySQL, and a reachable TCP port between the game server and gateway. Static hosting alone cannot run this server.

## Non-goals

- Do not replace the original gameplay with a mock game.
- Do not treat Supabase/Postgres as a drop-in replacement for MySQL.
- Do not modify KIỆT WATCH as part of TORI work.
- Do not publish credentials, private keys, or database passwords.
