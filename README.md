# HARONG frontend demo

HARONG is a frontend-only class-demo MVP for NCF student housing and roommate discovery around Naga City. Names, prices, ratings, contacts, reviews, and conversations are fictional sample data. There is no backend, database, or real authentication. Demo state is stored in versioned `localStorage` keys in the current browser.

HARONG is an installable web app that stands in for the native Android app in this demo. It is not a native Android app.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000 to view the demo.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm test
```

## Demo routes

- `/` — landing page and demo role entry points
- `/listings` — searchable, filterable sample listings with list/map views
- `/listings/[id]` — listing details and sample ratings
- `/compare` — compare selected listings
- `/roommates` — sample roommate listings and matching
- `/dashboard` — owner listing management
- `/messages` — sample listing conversations
- `/messages/[id]` — participant-only demo thread with local simulated replies
- `/notifications` — local demo notifications for messages, moderation, reports, and ratings
- `/demo/outbox` — simulated confirmation, reset, message, and moderation email previews
- `/admin/queue` — demo moderation queue
- `/admin/analytics` — privacy-suppressed aggregate charts and CSV export
- `/profile` and `/privacy` — local demo profile and privacy notice

## Sample accounts

Use the DemoBar to switch accounts and roles:

- Student: Charlie or suspended sample account Mark
- Owner: Tim, Rosa, or Mang Nel
- Admin: Ava

On `/login`, a password shorter than 8 characters fails; five failed attempts within 10 minutes lock that email for 5 minutes. Use a longer password to sign in to a non-suspended sample account. Suspended accounts are blocked from login.

Registration and confirmation are simulations; no email is sent. Any new profile is stored only in this browser.

The DemoBar links to the simulated email outbox. Outbox entries are previews only; no messages leave the browser.

## Resetting the demo

Use **Reset demo data** in the top DemoBar to clear saved changes and restore the sample state. Alternatively, clear this site's localStorage in the browser. The map is a schematic SVG rendered from approximate sample coordinates and works offline; it does not use map tiles or show street geometry. The campus location in `src/lib/constants.ts` is an approximate Naga City placeholder and should be replaced with exact campus coordinates. External directions links open a map app and need internet.

The service worker shows the HARONG offline page only when the browser reports that it is offline and a requested page is not cached. Messaging, moderation, map placement, and other features remain local simulations; no message or email is sent.

Open **Demo guide** in the DemoBar for four presenter scenarios with saved checklist progress. Press **Shift+R** to open the reset confirmation.

The session timeout defaults to 30 minutes. To shorten it for a demo, set `NEXT_PUBLIC_DEMO_TIMEOUT_SECONDS` (for example, `90`) before building.

See [DEMO.md](./DEMO.md) for click-by-click presentation scenarios and limitations.
