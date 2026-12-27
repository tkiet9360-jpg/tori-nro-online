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
