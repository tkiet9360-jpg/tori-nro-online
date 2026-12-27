# TORI NRO — browser multiplayer project

This repository is the separate TORI project. It is not connected to KIỆT WATCH.

**Current state:** the repository contains a Node.js binary WebSocket-to-TCP gateway and a browser protocol diagnostic client. It is not yet a playable browser game and does not include a publicly running Java game server.

## Gateway

The gateway forwards binary WebSocket packets at `/game` to the original Java server over TCP. It does not implement game rules, login, rendering, maps, or character controls.

### Environment

- `PORT`: HTTP/WebSocket listening port (default `8080`)
- `GAME_HOST`: reachable Java server host (default `127.0.0.1`)
- `GAME_PORT`: Java server TCP port (default `14445`)
- `MAX_GAME_CONNECTIONS`: maximum concurrent browser sessions (default `50`)
- `GATEWAY_TOKEN`: optional shared secret; clients connect to `/game?token=...`

Copy `.env.example` to `.env` for local setup. Replace all example passwords and secrets. Never commit real credentials.

### Endpoints

- `GET /health`: confirms the gateway process is running; it does not check the Java server.
- `GET /ready`: checks whether the configured Java TCP server is reachable; returns HTTP 503 when it is not.
- `GET /assets/<path>`: read-only access to files inside `TORI_RES_DIR` (defaults to `java-server/res`).
- `WS /game`: binary game packet relay.

### Run locally

```sh
npm install
npm test
npm start
```

For a real connection, the Java server must already be running and reachable from the gateway at `GAME_HOST:GAME_PORT`. A successful `/health` response alone does not mean the game server is available; check `/ready`.

## Original project requirements

The supplied Java source has `dragon.server.Dragon` as its entry point and starts the original TCP game server on port `14445`. The server expects eight MySQL schemas: `ae_data`, `ae_game`, `ae_player`, `ae_rank`, `ae_lucky`, `ae_option`, `ae_effect`, and `ae_game2`. Matching SQL dump files were supplied.

The Java server, database schemas/data, and original resource archive must be installed and configured on a host that remains online. GitHub Pages only serves static browser files; it cannot run this gateway, Java server, or MySQL.

## Browser client

A protocol diagnostic page is under [`web-client/`](web-client/). It can test the WebSocket binary relay, key handshake, and selected original server packets. It is not yet a playable browser client: login flow, complete asset metadata, full scene rendering, character movement, combat, inventory, and chat still need implementation.

See [`docs/BROWSER_PROTOCOL.md`](docs/BROWSER_PROTOCOL.md), [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md), and [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md) for verified protocol findings and remaining work.
