# Thermometer Sync Relay (Optional, Self-Hostable)

A minimal in-memory WebSocket relay for forwarding end-to-end encrypted (`AES-GCM`) Thermometer Sync envelopes between paired devices.

- **No accounts, emails, or passwords.**
- **Zero readable user data stored.** The relay only sees opaque `roomId`, `ivBase64`, and `ciphertextBase64`.
- **Works for both:**
  - **Same Wi-Fi:** run directly on your PC (`ws://<local-ip>:8787`).
  - **Cross-network:** deploy behind TLS (`wss://...`) on any Node.js host (Fly.io, Railway, Render, VPS). Hosting at high scale carries normal server bandwidth costs.

## Run

```bash
npm install ws
node server.mjs
```
