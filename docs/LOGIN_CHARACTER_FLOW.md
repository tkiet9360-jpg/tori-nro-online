# TORI login and character protocol notes

Verified against the Java handlers on `tori-foundation`:
- `java-server/src/dragon/server/Controller.java`
- `java-server/src/dragon/server/Service.java`
- `web-client/bootstrap.js`

These notes describe server-side packet expectations. They do not claim that browser login or gameplay is implemented.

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

## Character selection and creation

- After login, the server's `Service.initSelectChar()` sends an empty command `2`. The browser must handle this server packet as the character-selection state.
- Character creation is command `-28`, subcommand `2`, followed by name (Java modified-UTF), gender byte, and hair byte. `web-client/bootstrap.js` now exports `buildCreateCharacterPayload()` and `sendCreateCharacter()` with validation for 5–10 ASCII alphanumeric characters, gender 0–2, and hair 0–255.
- The server lowercases the name and accepts only 5–10 ASCII letters/digits. It checks for duplicate names and creates a character only for gender values 0, 1, or 2.
- A newly created character is assigned a starting map and position by the server; the browser must wait for authoritative server packets rather than inventing local character state.

## Current implementation boundary

The browser currently has packet framing/key handling and payload builders for client setup and login, plus selected map-data decoders. It does not yet implement a complete login UI, character-list parser/renderer, character creation UI, original sprite/map renderer, movement, combat, inventory, or chat.

## Required next checks

1. Recover the exact type/version and resource compatibility from the matching original client or server configuration.
2. Finish reading the complete character-list and character-create response formats before implementing UI handlers.
3. Import the private SQL dumps into a private MySQL instance and verify the account/player schemas.
4. Run a controlled end-to-end login test only after the server and gateway are live.
5. Never commit SQL dumps, passwords, or live account credentials to this repository.
