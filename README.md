# Chessium

Chessium (شيسيوم) is a bilingual (English / Arabic) chess web app and PWA featuring:

- Live online multiplayer chess (Bullet, Blitz, Rapid & Casual) via WebSockets
- Calibrated Stockfish bots (400–3190 Elo) running locally in WebAssembly
- 2,200+ interactive chess puzzles & Puzzle Rush
- 67 interactive Academy lessons & Opening Explorer
- Bilingual AI Chess Coach (Gemini API proxy with offline Stockfish fallback)
- Firebase Authentication & Cloud Firestore sync (optional)

## Development

```bash
npm install
cp .env.example .env   # Optional: set GEMINI_API_KEY for the AI Coach proxy
npm start
```

The server listens on `process.env.PORT` (default `3000`).

## Scripts

- `npm run build` — syntax check all server and client JS files
- `npm run lint` — lint `firestore.rules` and syntax-check JS files
- `npm test` — run chess logic and data integrity tests (`node --test`)
- `npm run build:pages` — build static GitHub Pages bundle into `dist-pages/`
