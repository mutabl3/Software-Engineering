# Smart Campus Room Availability Checker

A React + Vite app that tells you whether a campus study room is free for a
requested time slot. Booking logic is a single pure function; the UI is a
lightweight form that shows a clear Available / Unavailable result.

## Quick start

```bash
npm install      # install dependencies
npm run dev      # start the dev server (Vite)
```

## Commands

| Command            | Description                          |
|--------------------|--------------------------------------|
| `npm install`      | Install dependencies                 |
| `npm run dev`      | Start the dev server                 |
| `npm run build`    | Produce a production build in `dist/`|
| `npm run test`     | Run the Vitest test suite            |
| `npm run lint`     | Run ESLint                           |
| `npm run typecheck`| Run the TypeScript type checker      |
| `npm run preview`  | Preview the production build locally |

## Project structure

```
src/
  utils/
    booking.js        # canBook() — pure booking logic (AC1–AC5)
    booking.test.js   # Vitest cases for the booking rules
  App.jsx             # UI: time inputs, check button, result banner
  main.tsx            # React entry point
```

## Acceptance criteria

The `canBook({ start, end, now, blocked, bookings })` function enforces:

- **AC1** — Invalid range: reject if `start >= end`, `end > 1440`, or
  `start <= now` (times are numeric minutes, e.g. `600` = 10:00).
- **AC2** — Max duration: reject if `end - start > 120` minutes.
- **AC3** — Blocked: reject if `blocked === true`.
- **AC4** — Overlaps: reject overlapping bookings. Touching endpoints are
  allowed (`end == other.start` or `start == other.end`).
- **AC5** — Purity: the `bookings` array must never be mutated.

## Default fixture

```
now = 540 (09:00), blocked = false, bookings = [{ start: 600, end: 660 }]
```

## CI

A GitHub Actions workflow (`.github/workflows/ci.yml`) runs `npm install` and
`npm run test` on every push.

## License

Private / unlicensed for now.

---

# Practice #11 — Engineering LLM-Enabled Applications

## What was built
Added an optional "Explain availability" feature to the Smart Campus Room Availability Checker. The AI/mock adapter only rephrases the already computed deterministic result. The `canBook` logic is completely untouched.

## Architecture & Trust Boundary
Student input → validation → existing `canBook` checker → structured result → AI adapter → validated explanation → UI.

## Contract (Slide 13)
- Input: `isAvailable`, `reasonCode`, `startTime`, `endTime`
- Output: `{ explanation: string, source: 'ai' | 'fallback' }`
- The system prompt in `src/ai/prompt.js` forbids the model from changing status or inventing facts.

## Why Mock Mode
The Bolt environment does not provide a server-side runtime for storing secrets. Per Slide 10, a clearly labeled mock adapter with the same contract is used. The real branch (`useAi: true`) is implemented in `src/ai/adapter.js` and activates upon deployment with `/api/explain`.

## Acceptance Criteria Verification (Practice #11)
- [x] AC1 — Existing booking logic unchanged
- [x] AC2 — Explanation agrees with the result
- [x] AC3 — Input validation implemented in `src/ai/validate.js`
- [x] AC4 — API error produces a safe fallback
- [x] AC5 — Visual distinction between status and explanation

## Agentic Review
Agentic code review was performed. No critical issues found in the AI adapter or UI integration. Human reviewer makes the final decision.