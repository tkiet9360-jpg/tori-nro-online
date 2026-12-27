# TORI NRO — browser multiplayer project

This repository is the separate TORI project. It is not connected to KIỆT WATCH.

**Current state:** this repository contains a Node.js binary WebSocket-to-TCP gateway and project documentation. It does not yet contain a playable browser client or a deployed Java game server.

## Gateway

The gateway forwards binary WebSocket packets at `/game` to the original Java server over TCP. It does not implement game rules, login, rendering, maps, or character controls.

### Environment

- `PORT`: HTTP/WebSocket listening port (default `8080`)
- `GAME_HOST`: reachable Java server host (default `127.0.0.1`)
- `GAME_PORT`: Java server TCP port (default `14445`)
- `GATEWAY_TOKEN`: optional shared secret; clients connect to `/game?token=...`

Copy `.env.example` to `.env` for local setup. Do not commit real credentials.

### Endpoints

- `GET /health`: gateway health check
- `WS /game`: binary game packet relay

### Run locally

```sh
npm install
npm start
```

## Original project findings

The supplied Java source has `dragon.server.Dragon` as its entry point and starts the original TCP game server on port `14445`. The server expects eight MySQL schemas: `ae_data`, `ae_game`, `ae_player`, `ae_rank`, `ae_lucky`, `ae_option`, `ae_effect`, and `ae_game2`. Matching SQL dump files were supplied.

The original Java source currently contains local MySQL connection settings that must be externalized before deployment. The browser client and full resource archive still need inspection and integration.

## Project notes

- [Verified project status](docs/PROJECT_STATUS.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)

## Important

A WebSocket relay alone is not a game. TORI is only considered playable after a browser client implements the original protocol and a running Java server accepts real player sessions. Do not substitute a mock game for the original gameplay.


## Browser client work

A protocol diagnostic page is under [`web-client/`](web-client/). It tests the WebSocket binary relay and the original server's key handshake; it is not yet a playable browser client. See [`docs/BROWSER_PROTOCOL.md`](docs/BROWSER_PROTOCOL.md) for verified packet framing and remaining implementation work.
