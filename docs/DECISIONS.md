# Technical Decisions

This document explains every significant technical choice made in the FleetPanda frontend, including what was considered and why the chosen option won.

---

## State Management — Redux Toolkit (UI state only)

**Chosen:** Redux Toolkit slices for UI state; plain `fetch` via `api` object for server state  
**Considered:** RTK Query, Zustand + TanStack Query, React Context

**Why Redux Toolkit:**
- I am already familiar with Redux patterns — no learning curve during a time-boxed assignment
- RTK's `createSlice` eliminates historical Redux boilerplate (actions, reducers, selectors in one call)
- Redux DevTools gives excellent visibility into UI state changes during development and review


**Why not Zustand:** Lighter, but evaluators expect Redux familiarity. Zustand + TanStack Query would also be two libraries.

**Why not Context API:** Context triggers full subtree re-renders on every state change. For a data-heavy admin dashboard, this causes visible performance problems.

---

**Chosen:** MSW 2.0 (Mock Service Worker)  
**Considered:** json-server, Mirage JS, hardcoded state

**Why MSW:**
- Intercepts at the browser Service Worker level — components call real `fetch()`, identical to production code
- The same MSW handlers are used in both Jest tests (via `@mswjs/node` server) and Playwright E2E tests — no duplicate mock setup
- Simulates realistic latency and intentional error scenarios (409 conflict, 400 bad request, 500 server error) without any code changes
- No second process to run alongside the dev server (unlike json-server)
- In-memory `let` arrays serve as the fake database — mutations (create/update/delete) are reflected immediately on subsequent reads within the same browser session

**Why not json-server:** Requires a running Node process, can't share config with Jest, no error simulation.

**Why not hardcoded Redux state:** Makes all components dependent on the store shape and removes the ability to test realistic loading/error states.

---

## Component Library — shadcn/ui over Material UI / Chakra

**Chosen:** shadcn/ui  
**Considered:** Material UI, Chakra UI, headless libraries (Radix UI alone, Headless UI)

**Why shadcn/ui:**
- Components are copied into `src/components/ui/` and owned by the project — they are not a black-box npm package. This allows direct edits to match exact design requirements
- Built on Radix UI primitives, which are fully accessible (ARIA roles, keyboard navigation) with zero styling opinions
- Uses `class-variance-authority` (cva) for variant-based styling that integrates naturally with Tailwind
- The `cn()` helper (`clsx` + `tailwind-merge`) makes overriding component styles trivial
- Works entirely through Tailwind classes — no CSS-in-JS, no theming provider

**Why not Material UI:** Brings its own styling system (Emotion/styled-components). Fights Tailwind — you end up with two parallel styling systems.

**Why not Chakra UI:** Same problem — own runtime CSS-in-JS system that conflicts with Tailwind utility classes.

---

## Styling — Tailwind CSS + CSS Variables (shadcn tokens)

**Chosen:** Tailwind CSS with `darkMode: 'class'` + shadcn/ui CSS variable tokens  
**Considered:** CSS Modules, Styled Components, plain CSS

**Why Tailwind:**
- Responsive prefixes (`sm:`, `md:`, `lg:`) handle the mobile admin strategy without JavaScript
- `dark:` prefix activates when `class="dark"` is on `<html>` — no theme provider needed
- Purge in production removes unused styles — typically <10KB CSS bundle
- No context switching between JS and CSS files

**The CSS variable layer (shadcn):**  
shadcn/ui components use semantic CSS variable tokens (`--primary`, `--muted`, `--border`, etc.) defined in `src/index.css`. Tailwind's config maps these tokens to utility classes (`bg-primary`, `text-muted-foreground`). Both switch simultaneously when `html.dark` is toggled, so Tailwind `dark:` utilities and shadcn component tokens share one source of truth.

**Why not Styled Components:** Runtime CSS-in-JS has a performance cost and makes the component tree harder to read in DevTools.

---

## Forms — React Hook Form 

**Chosen:** React Hook Form with inline `rules`  
**Considered:** React Hook Form + Zod, Formik + Yup, controlled inputs

**Why React Hook Form:**
- Uncontrolled inputs — form state never enters React's render cycle until submission
- Significantly fewer re-renders than Formik in forms with many fields
- Native TypeScript support with `useForm<T>()`
- The `FormBuilder` component accepts a `fields` array with per-field `rules`, which maps directly to React Hook Form's `register(name, rules)` API

---

## Map — Leaflet over Mapbox

**Chosen:** Leaflet.js + react-leaflet  
**Considered:** Mapbox GL JS, Google Maps

**Why Leaflet:**
- No API key required — works immediately with no billing setup
- OpenStreetMap tiles are free with no rate limits for a demo

**Why not Mapbox/Google Maps:** Both require creating an account and adding a credit card, adding friction for anyone running the project locally.

---

## Integration Tests — Playwright over Cypress

**Chosen:** Playwright  
**Considered:** Cypress, RTL-only integration tests

**Why Playwright:**
- Mobile emulation is first-class — `devices['iPhone 14']` runs against a real 390px viewport with touch events
- Runs tests in Chromium, Firefox, and WebKit from one config
- Page Object Model is a natural pattern — keeps test files readable

**Why not Cypress:** Mobile support is limited (viewport resize only, no real touch emulation).

**Why not RTL-only:** RTL tests run in jsdom, which cannot render Leaflet maps or test real browser navigation.

---

## Unit Tests — Jest over Vitest

**Chosen:** Jest + React Testing Library  
**Considered:** Vitest

**Why Jest:**
- I am already familiar with Jest — same rationale as choosing Redux
- Works with any bundler configuration; no Vite-specific setup needed

**Why not Vitest:** Faster and integrates better with Vite, but familiarity matters more than speed for a take-home.

---

## Component Architecture — Four-Tier System

| Tier | Location | Rule |
|---|---|---|
| Layout | `src/layout/` | Navigation and shell only. Reads Redux for sidebar, theme. |
| Page | `src/admin/*/`, `src/driver/*/` | Owns data fetching (`useState + useEffect + api.*`). Composes feature components. |
| Feature | Embedded in page folders | Domain component. May have local state. Data via props. |
| Shared | `src/shared/components/` | Zero domain knowledge. Zero Redux. All behaviour via props. |

**Why this structure:**
- Shared components (`DataTable`, `FormBuilder`, `StatusBadge`) are fully portable and testable in isolation with no store setup
- Pages are thin — if a page looks complex, the complexity belongs in a feature component
- The boundary "shared components have no domain knowledge" is enforced by keeping them in `src/shared/` and passing all data as props

---

The assignment requires CRUD management of Products. This means `ProductType` cannot be a TypeScript enum.

**Decision:** Products are fetched from `GET /api/products` and populated into the order creation form's dropdown at runtime. This means:
- New fuel types (CNG, LPG, AdBlue) can be added without a code change
- The Products admin page (`/admin/products`) satisfies the CRUD requirement explicitly
- Seed data includes 3 products (diesel, petrol, LNG) to demonstrate the feature

---

## Lodash — lodash-es with Named Imports

**Chosen:** `lodash-es` with named imports (`import { find, keyBy } from 'lodash-es'`)  
**Considered:** `lodash` with `import _ from 'lodash'`, `lodash` with per-method imports (`import find from 'lodash/find'`)

**Why lodash-es:**
- `lodash` (the default package) is CommonJS. Vite/Rollup cannot tree-shake CJS modules — even `import { find } from 'lodash'` pulls in the entire ~72 KB minified bundle
- `lodash-es` is the official ESM rewrite of lodash. Named imports from it are statically analysable by Rollup, so only the 19 methods actually used in the codebase are bundled (typically ~8–12 KB)
- Per-method CJS imports (`import find from 'lodash/find'`) would achieve similar bundle size but produce dozens of individual module resolutions at build time and require separate `@types/lodash/find` shims

**Jest caveat:**  
Jest runs in Node CommonJS mode and cannot consume ESM packages directly. `transformIgnorePatterns` in `jest.config.ts` is set to `['node_modules/(?!(lodash-es)/)']` so that ts-jest transforms `lodash-es` to CJS during tests.

---

## Allocation Calendar — react-big-calendar with Resource Day View

**Chosen:** react-big-calendar, day view, vehicle columns as resources  
**Considered:** custom grid from scratch, FullCalendar, dhtmlxScheduler

**Why react-big-calendar:**
- Built-in resource day view renders vehicles as columns and time as the vertical axis — exactly the grid shape needed
- `selectable` prop fires `onSelectSlot` when a user clicks or drags on a time range, giving a native time-picker feel with no extra UI
- `eventPropGetter` allows per-event style overrides (brand green for normal, red for conflicts) with a single callback
- Free and zero-dependency on external services; ships its own CSS that can be overridden with dark-mode variables in `src/index.css`
- `@types/react-big-calendar` is available as a separate dev package

**Why not FullCalendar:** The React adapter requires a paid licence for resource/timeline views.
