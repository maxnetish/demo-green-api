# GREEN-API Demo

Single-page React demo for the GREEN-API Telegram API: sign in with an instance, read incoming messages, and send messages. New messages are received by polling with RxJS.

## Stack

- React 19 + TypeScript, no server-side rendering
- Vite 8
- RxJS
- Vitest + Testing Library (jsdom)
- Oxlint

## Getting started

```bash
npm install
npm run dev
```

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server with HMR |
| `npm run prod` | Build, then serve the production bundle locally |
| `npm run build` | Typecheck and build to `dist/` |
| `npm run preview` | Serve an existing `dist/` build |
| `npm run test` | Run tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run Oxlint |

Run a single test file with `npm run test -- src/App.test.tsx`.
