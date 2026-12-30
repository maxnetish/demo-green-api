# AGENTS.md

## Stack

React 19 + TypeScript SPA built with Vite 8. No server-side rendering. Polling and state streams use RxJS. Tests use Vitest + Testing Library (jsdom); linting uses Oxlint.

## Commands

```bash
npm install          # install dependencies
npm run dev          # dev server with HMR
npm run prod         # build, then serve the production bundle locally
npm run build        # typecheck (tsc -b) + production build to dist/
npm run preview      # serve an existing dist/ build
npm run test         # run all tests once
npm run test:watch   # tests in watch mode
npm run lint         # oxlint
```

- Run a single test file: `npm run test -- src/App.test.tsx`
- `build` fails on TypeScript errors because it runs `tsc -b` before Vite.
- `preview`/`prod` serve `dist/`; `prod` rebuilds first, plain `preview` does not.

## Layout

- `src/main.tsx` — entrypoint, mounts `<App />` into `#root`.
- `src/App.tsx` — the single page; widgets live here or in components it imports.
- `src/test/setup.ts` — Testing Library cleanup and jest-dom matchers; referenced from `vite.config.ts`.
- Tests are colocated as `src/*.test.tsx`.

## Product

Single-page demo for the GREEN-API:

- Docs: https://green-api.com/telegram/docs/ (Russian). No SDK — implement REST calls directly from these docs.
- Login widget using GREEN-API `idInstance` + `apiTokenInstance`.
- Message feed showing incoming messages.
- Form to send a message.
- Incoming messages are fetched by polling GREEN-API; polling must be modeled with RxJS Observables, not ad-hoc `setInterval` in components.

Once the demo works end-to-end, add a container image and a deploy script.

## GREEN-API polling gotchas

Verified against green-api.com docs; these are the mistakes that cost the most time. All GREEN-API products (WhatsApp, Telegram, MAX) share the same `/waInstance{idInstance}/...` HTTP shape, so endpoint examples carry over between them; only `apiUrl` of the instance differs.

- Polling is a two-call cycle: `GET {apiUrl}/waInstance{idInstance}/receiveNotification/{apiTokenInstance}` to take a notification, then `DELETE .../deleteNotification/{apiTokenInstance}/{receiptId}` to acknowledge it. If you skip the delete, the same notification is returned again.
- `receiveNotification` long-polls for ~5 s and returns an empty response on timeout. Empty response means "queue empty", not an error; keep polling.
- `receiveTimeout` is optional and accepts 5–60 seconds.
- Notifications are FIFO and expire from the queue after 24 hours.
- GREEN-API rate-limits `receiveNotification` per second; poll with a delay instead of a tight loop.
- The API token is part of the URL path. Never hard-code it, log full request URLs, or commit an env file with real credentials.

## Hard Constraints

1. **No Dead or Ritual Code:** Empty loops, unused variables, redundant wrappers, and boilerplate "for solidity" are strictly forbidden.
2. **Minimalism (KISS / YAGNI):** If a task can be solved in 5 lines, do not write 20. Do not create premature abstractions.
3. **Strict Scope:** Modify only the files and code blocks directly required by the task. Do not touch unrelated logic.
4. **UI & Layout Protection:** Do NOT alter CSS, classes, margins, or element positioning unless explicitly instructed to fix styles.
5. **Passing Tests Are Not an Excuse:** Green tests do not justify bloated code or broken UI layouts.

## Pre-Response Self-Review

1. Review your generated diff line by line.
2. Remove every line that does not directly contribute to the required behavior.
3. Verify that adjacent components and UI layouts remain untouched.

## Version Control

- **DO NOT commit automatically.** Only commit when explicitly requested by the user.
- Wait for a clear command like "make a commit" or "commit" before committing.

## Conventions

- Put all GREEN-API HTTP calls in one service layer that returns RxJS Observables; components consume the streams and do not call the API directly.
- Keep user-entered credentials out of the repository and out of logs.
- Functions with more than one parameter take a single named-arguments object: `checkAccount({credentials, phoneNumber})`, not `checkAccount(credentials, phoneNumber)`. Named arguments read better at call sites and give clearer IDE hints.
- One entity — one file; DTOs of the GREEN-API responses live in `src/api/dto/`.
