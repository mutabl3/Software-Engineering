# AGENTS.md

Rules for any agent working on this project.

## Acceptance criteria

- Do not change AC1–AC5. The rules in `src/utils/booking.js` are the source of
  truth and must continue to satisfy the existing test cases in
  `src/utils/booking.test.js`.

## Architecture

- Do not add databases. This project is an in-memory UI; no Supabase, no
  PGlite, no external persistence layer.
- Keep the booking logic in `src/utils/booking.js`. Do not move it, duplicate
  it, or split it into multiple files. The UI in `src/App.jsx` consumes it via
  `@/utils/booking.js`.

## Data integrity

- Never mutate the `bookings` array passed to `canBook`. The function must
  remain pure and side-effect free; the AC5 data-preservation test must stay
  green.

## Commands

- `npm run dev` — start the dev server.
- `npm run test` — run the Vitest suite.
