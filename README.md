# HARONG frontend demo

HARONG is a frontend-only class-demo MVP for NCF student housing and roommate discovery around Naga City. Names, prices, ratings, contacts, and reviews are hardcoded sample data. The demo has no backend, database, or real authentication; the role and compare selections are saved in versioned localStorage keys.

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
```

## Demo routes

- `/` — landing page and demo role entry points
- `/listings` — searchable, filterable sample listings
- `/listings/[id]` — listing details and sample ratings
- `/compare` — compare selected listings
- `/dashboard` — owner dashboard placeholder

Use the DemoBar role selector to change the navigation. Reset demo data clears the saved role and compare selection. The campus location in `src/lib/constants.ts` is an approximate Naga City placeholder and should be replaced with exact campus coordinates.
