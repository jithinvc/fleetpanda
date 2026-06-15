# FleetPanda Fleet Tracking Platform

A full-stack frontend take-home assignment. Two interfaces: an **Admin** app for fleet managers, and a **Driver** app for field drivers.

**Live demo:** https://fleetpanda-five.vercel.app

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173. MSW intercepts all API calls automatically in dev.

## Interfaces

| Interface | URL | Switch via |
|---|---|---|
| Admin | `/admin/dashboard` | "Driver view" in sidebar |
| Driver | `/driver/shift` | "Admin" in topbar |

## Features

**Admin** — Dashboard · Fleet map (30s polling) · Orders (create/assign) · Allocation calendar (time-slot bookings per vehicle, conflict detection at time level) · Inventory (stock alerts) · Products/Hubs/Drivers/Vehicles CRUD

**Driver** — Shift (start/end, delivery cards, mark complete/failed) · Map (GPS update) · Shift history

## Running tests

### Unit & component tests (Jest + React Testing Library)

```bash
npm test                  # run all unit and component tests once
npm test -- --watch       # re-run on file save
npm test -- --testPathPattern=slices   # run a single file/pattern
```

Tests live in `src/__tests__/`. They cover Redux slices, shared UI components, and MSW-backed API integration.

### Coverage report

```bash
npm run test:coverage
```

Outputs a summary table in the terminal and writes a full line-by-line HTML report to:

```
coverage/lcov-report/index.html
```

Open that file in a browser to browse coverage by file and see which lines are hit.

Coverage is collected from `src/**/*.{ts,tsx}` (mocks and `main.tsx` excluded).

### End-to-end tests (Playwright)

```bash
npx playwright install    # one-time: download browser binaries
npm run test:e2e          # run all E2E flows against the dev server
npx playwright test --ui  # open the interactive Playwright UI
```

E2E tests live in `e2e/` and cover three key workflows:
- Admin creates an order and allocates a vehicle
- Driver starts a shift and completes a delivery
- Admin views the fleet map and inventory

## Stack

React 18 · TypeScript · Vite · Redux Toolkit · React Hook Form · Leaflet · react-big-calendar · MSW 2 · Tailwind CSS · Jest + RTL · Playwright

See [`docs/DECISIONS.md`](docs/DECISIONS.md) for tech choice rationale.

## Demo scenarios pre-loaded

- **South Terminal** — critical diesel stock (1,800 / 20,000 L) — visible in Inventory
- **TRK-104** — two overlapping allocations tomorrow (08:00–13:00 and 10:00–15:00) — shown as red conflict events in the Allocation calendar
- **Driver 1** (Ravi Shankar) — order in transit today — visible in Driver shift view

The following scenarios are tested and working
- Admin creates order and allocates vehicle
- Driver starts shift and completes delivery
= Admin views fleet map and inventory updates

## Docs

- [`docs/STATE_MANAGEMENT.md`](docs/STATE_MANAGEMENT.md)
- [`docs/DECISIONS.md`](docs/DECISIONS.md)
