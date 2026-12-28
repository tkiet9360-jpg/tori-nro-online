# TORI login and character protocol notes

Verified against the Java handlers on `tori-foundation`:
- `java-server/src/dragon/server/Controller.java`
- `java-server/src/dragon/server/Service.java`
- `web-client/bootstrap.js`
- `web-client/index.html`

These notes describe server-side packet expectations. A successful static-page deployment is not proof of a live game session.

## Connection and client setup

1. Open the binary WebSocket gateway at `/game`; the gateway must forward binary frames to the Java TCP server.
2. Send the unencrypted key request: command `-27` with an empty payload.
3. Decode the server key response and use the negotiated key for subsequent packet framing and payload encoding.
4. Send command `-29`, subcommand `2` (client setup), with this payload:
   - subcommand byte: `2`
   - client type byte
   - zoom byte (server accepts 1 through 4)
   - big-endian flag (boolean)
   - screen width (signed 32-bit integer)
   - screen height (signed 32-bit integer)
   - QWERTY flag (boolean)
   - touch flag (boolean)
   - Java modified-UTF version string

The server then marks the client setup as accepted and sends image-source/version/link metadata. The exact client type and version must be recovered from the matching original client; do not guess them.

## Login

Send command `-29`, subcommand `0` with:
- subcommand byte: `0`
- username as Java modified-UTF
- password as Java modified-UTF
- version as Java modified-UTF
- client type byte

The handler rejects login if client setup has not completed, if the session is already logged in, or if username/password fail validation. It queries the account database and may return a dialog/error rather than a successful session. Successful authentication depends on the original database records and all required schemas being available.

## What happens after login

The Java login handler reads `playerId` from the account row:

- If `playerId != -1`, the server loads the existing character and its related data from the character, inventory, item, magic-tree, friend, and other tables. It then attaches that character to the session and proceeds into the game. This path does **not** send a character-list packet first.
- If `playerId == -1`, the session has no character. The server's `Service.initSelectChar()` sends an empty command `2`. The browser should show the create-character step when this packet arrives.
- This source does not expose a multi-character list/selection response in this login path. Do not build a fictional character list from the empty command `2`.

## Character creation

Character creation is command `-28`, subcommand `2`, followed by:
- name (Java modified-UTF)
- gender byte
- hair byte

The server lowercases the name and accepts only 5–10 ASCII letters/digits. It checks for duplicate names and creates a character only for gender values 0, 1, or 2. The starting map and position are selected by the server based on gender. The browser must wait for authoritative server packets rather than inventing local character state.

`web-client/bootstrap.js` exports `buildCreateCharacterPayload()` and `sendCreateCharacter()` with matching client-side validation.

## Current implementation boundary

The browser page contains diagnostic controls for connection, client metadata, login, character creation, map data, and touch movement. The packet helpers and selected map/background decoders are implemented and have tests. This is still not a complete playable browser client: original sprite animation/rendering, complete in-game packet handling, authoritative character rendering, combat, inventory, chat, and end-to-end verification remain unfinished.

## Required next checks

1. Recover the exact type/version and resource compatibility from the matching original client or server configuration.
2. Verify the account row's `playerId` and all related records in a private database.
3. Import the private SQL dumps into a private MySQL instance and verify the account/player schemas.
4. Run a controlled end-to-end login test only after the Java server, database, and gateway are live.
5. Never commit SQL dumps, passwords, or live account credentials to this repository.
