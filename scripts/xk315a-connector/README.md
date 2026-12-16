# XK315A Windows RS232 Connector (M14)

## Hardware Setup
- **Device:** XK315A Digital Weighing Indicator
- **Connection:** RS232 / DB9 serial cable (or USB-to-RS232 adapter) to Windows PC
- **Suggested Initial Port Settings:** `9600` baud, `8` data bits, `NONE` parity, `1` stop bit (`8N1`) — **verify against actual indicator settings before enabling live parsing.**

## Architecture (`connector.mjs`)
1. `SerialFrameBuffer` accumulates fragmented RS232 chunks (`CR`/`LF` terminated) into raw text & hexadecimal bytes without assuming or inventing unverified protocol layouts.
2. `LocalSqliteQueue` uses built-in `node:sqlite` (`DatabaseSync`) to persist every captured reading locally during internet outages.
3. `syncPendingToErp` pushes queued frames idempotently to `POST /api/v1/m14/offline-sync` over authenticated HTTPS/HTTP.

## Diagnostic Mode First
Until raw frames are recorded under known weights (`NO_LOAD`, `KNOWN_TEST_LOAD`, `CHANGING`, `STABLE`, `REMOVAL`) and verified in the M14 **Raw XK315A Frame Capture** tab, `protocol_verified` remains `false`.
