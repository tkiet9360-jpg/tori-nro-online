# TORI implementation plan

## Phase 1 — recover and verify original project

- [x] Inspect Java server source archive.
- [x] Identify the server entry point and TCP port.
- [x] Confirm the eight database names against the supplied SQL dump names.
- [x] Inspect the `imageCollision.zip` filename listing and confirm the Java loader's numeric PNG naming convention (161 PNGs listed).
- [ ] Inspect the complete `x1.zip`–`x4.zip` and original client ZIP directory listings.
- [ ] Identify the original client entry point, protocol implementation, image/audio resources, and build configuration.
- [ ] Build the unmodified Java server locally and record all missing dependencies or runtime errors.

## Phase 2 — make the original server configurable

- [x] Replace hard-coded MySQL host/user/password values with environment variables.
- [x] Keep all eight schema names explicitly mapped in the Java connection layer and database setup guide.
- [ ] Verify SQL import into a compatible MySQL version.
- [ ] Run server startup and verify port 14445 is listening.
- [ ] Add safe health and startup diagnostics without exposing secrets.

## Phase 3 — browser transport and client

- [x] Keep a binary WebSocket-to-TCP gateway as a transport layer.
- [ ] Verify gateway-to-server packet forwarding with a protocol test client.
- [x] Inspect the Java server login and character packet handlers; document verified command layouts in `docs/LOGIN_CHARACTER_FLOW.md`.
- [ ] Recover exact original client type/version and resource compatibility before attempting browser login.
- [ ] Port rendering, maps, sprites, animation, UI, controls, login, and gameplay from original assets and protocol.
- [ ] Test on iPhone Safari and desktop browsers.

## Phase 4 — deployment

- [ ] Select hosting only after confirming persistent Java, MySQL, and TCP networking support.
- [ ] Deploy the Java server and database in a private network.
- [ ] Deploy the WebSocket gateway with a secret token and TLS.
- [ ] Test login, movement, map changes, combat, chat, reconnects, and multiple players.
- [ ] Publish only after end-to-end tests pass.

## Acceptance criteria

The project is not considered playable until a browser user can connect to the original server, log in, enter the world, move, interact, and see another player through the original game protocol.
