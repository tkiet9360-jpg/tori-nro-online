# TORI NRO Web Gateway

A binary WebSocket-to-TCP relay for connecting a browser client to a TORI/NRO Java game server.

## Environment

- `PORT`: HTTP/WebSocket listening port (default: `8080`)
- `GAME_HOST`: reachable game server host (default: `127.0.0.1`)
- `GAME_PORT`: game server TCP port (default: `14445`)
- `GATEWAY_TOKEN`: optional shared token; clients connect to `/game?token=...`

## Endpoints

- `GET /health`: health check
- `WS /game`: binary game packet relay

## Run

```sh
npm install
npm start
```

## Important

This is only a network gateway. It is **not** the Java game server and does not provide a playable game by itself. A compatible TORI/NRO server must be running and reachable at `GAME_HOST:GAME_PORT`, and the browser client must implement the original game protocol. For deployment, the gateway and Java server must be placed on a network where the gateway can reach the game server's TCP port.
