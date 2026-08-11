# Nova Chat

A real-time chat application built with TypeScript, Express, and Socket.IO.

## Features

- Join with a display name
- Real-time messaging in a shared room
- Online user list
- Message history for new joiners
- Health check at `GET /health`

## Getting started

```bash
npm install
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Use multiple tabs or browsers to try multi-user chat.

Development with auto-reload:

```bash
npm run dev
```

## API

| Route | Description |
|-------|-------------|
| `GET /` | Chat UI |
| `GET /health` | `{ "ok": true }` |

## Socket events

**Client → server**

- `join` — set display name
- `chat` — send a message

**Server → client**

- `history` — recent messages
- `message` — new message
- `users` — online usernames
- `error` — validation errors
- `system` — reserved for future use
