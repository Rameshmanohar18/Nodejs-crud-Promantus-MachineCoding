# 07 — Authenticated Socket.IO events

Socket connections send the access token in `handshake.auth.token`. Admins join `admin-room`; user creation/update/deletion and five-second CPU/memory snapshots are emitted to that room. Keep the socket origin allowlist in `WEB_ORIGIN` aligned with your frontend.

Code: `src/realtime/socket.js`, `src/server.js`, and event calls in `src/routes/userRoutes.js`.

Try `node 07-websockets/client-example.js` after setting `API_URL` and `ACCESS_TOKEN` in the shell environment.
