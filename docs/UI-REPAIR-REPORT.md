# UI Repair Report

Date: 2026-12-12
Base commit: 623f593 (origin/main)
Tooling: Vite 7 dev server, Playwright headless Chromium, viewports 390x844 (mobile) and 1440x900 (desktop).

## Method

1. Read the repo docs and all client source under `client/src`.
2. Ran the client with `npm run dev -- --host 0.0.0.0 --port 5173`. No API server was started (`server/` is out of scope for this audit), so calls to `http://localhost:5000/api` fail by design of the environment.
3. An audit script opened every route at both viewports, saved full page screenshots, and reported console errors, horizontal overflow (`document.scrollWidth > innerWidth`), clipped text, elements past the viewport edge, and overlapping interactive elements.
4. Exercised reachable interactive states at 390x844: mobile menu open, OTP error on `/verify-email`, native registration validation, failed login. The long About page was captured in viewport-height segments.
5. Every screenshot was reviewed visually, not only by the geometric checks.

## Routes covered

| Route | Result without credentials |
|---|---|
| / | Rendered (landing) |
| /about | Rendered |
| /login | Rendered |
| /register | Rendered |
| /verify-email | Rendered (with and without ?token=) |
| /dashboard | Redirects to /login (blocked) |
| /report | Redirects to /login (blocked) |
| /map | Redirects to /login (blocked) |
| /admin | Redirects to /login (blocked) |
| /supervisor | Redirects to /login (blocked) |
| /reports/1 | Redirects to /login (blocked) |

## Defect D1 (fixed): OTP row overflows the card on /verify-email at 390x844

- Component: `client/src/pages/VerifyEmail.jsx`, the six numeric OTP inputs.
- Evidence before the fix: the card content area at 390px is 294px wide (16px page margin, 374px card right edge, 32px padding each side). Six fixed `w-12` (48px) boxes plus five 8px gaps need 328px, so the row overflowed by 34px and the sixth box ended at x=376, crossing the card border at x=374. Any viewport below about 424px was affected.
- Impact: the last digit input sits on top of the card edge on phones, in the flow every newly registered mobile user must complete.
- Fix: at `client/src/pages/VerifyEmail.jsx:179`, `w-12 h-14` became `h-14 min-w-0 flex-1 max-w-12`. Boxes flex to share the row and cap at 48px, so desktop rendering is unchanged.
- Verified after the fix: row width 294 = content width 294 at 390px, last box right edge at 342 inside the padding; desktop boxes remain 48px.

## Not changed, and why

1. `net::ERR_CONNECTION_REFUSED` console errors on `/` come from the missing local API. `StatsSection` returns null on error and `HolidayBanner` hides itself, so the page degrades cleanly. Environmental, not a UI defect.
2. The hero "See live impact" link targets `#impact`, which only exists when `StatsSection` renders (API up). It resolves with the API running, so it was left alone.
3. The six credential-protected routes were reviewed statically only; no runtime UI claim is made for them.

## Checks

- `npm run lint`: pass
- `npm run build`: pass
- `npm test`: 68 pass, 0 fail

## Screenshots

Captured alongside this audit (not committed): full page captures of all reachable routes at both viewports, before/after evidence for `/verify-email` at 390x844 and 1440x900, and raw JSON of the geometric checks.
