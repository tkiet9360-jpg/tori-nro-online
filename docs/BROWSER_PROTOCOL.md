# Browser client protocol notes

This document records only details verified in the recovered Java source.

## Transport

- Original game server: Java TCP socket on port `14445`.
- Browser transport: WebSocket binary frames to the separate Node gateway path `/game`.
- The gateway relays bytes without translating or changing the game's protocol.
- The server's proprietary packet protocol must therefore be implemented in the browser client.

## Packet framing

The original server uses a one-byte signed command followed by a payload length and payload bytes.

Before key negotiation, the client sends command `-27` with an empty payload: `E5 00 00` in hexadecimal.

The server responds with command `-27`. Its payload begins with the key length and a delta-encoded key. The source currently defines the key as the four ASCII bytes `rose`; the handshake sends the first byte directly and each later byte XORed with the previous key byte. The response then contains a Java modified-UTF username, a 32-bit big-endian port (`14445` in the recovered source), and a one-byte connect flag. The browser parser now decodes and exposes these fields as server handshake metadata.

After the handshake, command, header, and payload bytes are XORed with a cyclic key. Client-to-server frames use a two-byte big-endian payload length. Server-to-client frames usually use the same format, but these server command IDs use a three-byte little-endian length with the legacy 128-byte offset applied to each encoded length byte:

- `-32`, `-66`, `11`, `-67`, `-74`, `-87`, `66`

The read and write key cursors are independent and advance continuously across packets. A browser implementation must preserve both cursors and handle TCP data arriving in partial or combined chunks.

## Current browser diagnostic

`web-client/index.html` and `web-client/protocol.js` implement the WebSocket connection test, initial key request, key decoding, handshake metadata parsing, and packet framing. The page logs packet command IDs and sizes plus the handshake username and port.

This is a protocol diagnostic, not a playable client. It does not yet implement account login, character selection, map rendering, movement, combat, inventory, chat, or the game's original sprite animation pipeline. Those features require further protocol and asset mapping.

## Verified browser bootstrap sequence

The recovered `Controller.messageNotLogin()` and `Service` implementations establish this initial sequence:

1. Complete the `-27` key exchange before sending encrypted packets.
2. Send command `-29` with subcommand `2` and client metadata in this exact order: client type (byte), zoom level (byte, server accepts 1–4), endian flag (boolean), viewport width (32-bit integer), viewport height (32-bit integer), QWERTY flag (boolean), touch flag (boolean), and version string (Java modified UTF-8).
3. The server marks the client as configured and sends an image-source request, image-source version, and default server list.
4. Send command `-29` with subcommand `0` for account login: username (Java modified UTF-8), password (Java modified UTF-8), version string, and client type (byte). The server checks these credentials against its configured database.
5. After successful login, the server sends version and resource metadata. The client must request the required data/map/skill/item metadata and load the matching resource set.
6. When the client is ready to continue, command `-28` with subcommand `13` tells the server to send background-template data and then initialize character selection or enter the existing character's game session.

The new `web-client/bootstrap.js` module implements only the two verified payload layouts in steps 2 and 4. It does not open a socket, submit credentials, download image sources, or render the game. Its tests assert Java modified-UTF encoding, field order, viewport integer encoding, and zoom validation.

## Important compatibility and deployment constraints

- Do not expose an account login form until the gateway is deployed behind HTTPS/WSS and the server/database are configured. The current gateway is a byte relay, not an authentication or account service.
- Do not infer the correct `typeClient`, game version, zoom level, or resource-version compatibility from the browser platform. These must be matched to the server/client build before attempting real account login.
- The original client renderer and its map/sprite animation pipeline are still absent from the supplied archive. Completing the bootstrap handshake is not equivalent to a playable browser client.

## Browser-side server-data decoder

`web-client/server-data.js` now implements a bounds-checked Java `DataInputStream` reader and parses the full payload emitted by `Service.updateMap()` (command `-28`, subcommand `6` included): map-name list, NPC templates and their nested menu strings, and mob templates. Java modified UTF-8 is decoded explicitly, including NUL and UTF-16 surrogate pairs. Truncated packets, malformed strings, unreasonable counts, and unexpected trailing bytes are rejected rather than silently producing partial game data.

This packet contains only catalog/template metadata. It does **not** contain map tile geometry, collision images, NPC positions, or the live zone state; those are separate protocol/resource paths and remain to be implemented.


## Browser map packets decoded

The browser-side `server-data.js` parser now includes:

- `parseMapCatalog(payload)` for command `-28`, subcommand `6` (map names and NPC/mob templates).
- `parseMapScene(payload)` for command `10` (tile grid, player coordinates, waypoints, mobs, NPCs, items, background items/effects, background type, teleport type, and double-map flag).
- `parseTileSet(payload)` for command `-82` (tile collision/type lookup groups).

These parsers are covered by Node tests in `server-data.test.js`. They do not provide the image atlas decoding, sprite drawing, account login UI, or live multiplayer session by themselves. A real database-backed Java server and installed original resources are still required for an end-to-end playable game.


## Implementation update — 2026-12-27

The browser diagnostic has advanced beyond the initial transport-only stage described above. The current page includes:

- Client metadata setup and the verified account-login payload builder.
- Character-selection request and display of the stable leading fields from the authenticated character packet.
- New-character form and validation for the verified name/gender/hair payload format.
- Map catalog, map-template, map-info, tile metadata, and original background-layer packet handling.
- Touch D-pad, keyboard, and tap-to-move controls. Movement is gated on an accepted login session and an open WebSocket.
- Session cleanup on disconnect and guards against stale or closed sockets.

These are implemented browser-side paths and parser/test coverage, not proof of a successful live login. The configured gateway field remains a placeholder until a real gateway is deployed. A working database-backed Java server, matching client type/version, and reachable WSS gateway are still required. The map renderer remains diagnostic: it draws verified background placements and entity markers, not the complete original tile atlas, character sprites, or animations.
