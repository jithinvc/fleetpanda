# State Management

FleetPanda uses **Redux Toolkit** for UI state only. Server data is fetched directly with `fetch()` via a plain `api` object — Redux Toolkit Query is not used.

---

## The Split

| State Type | Tool | Examples |
|---|---|---|
| UI state | Redux slice | Active filter tab, selected order, sidebar open/closed, current theme |
| Server state | `useState` + `useEffect` + `api.*` | Orders list, hub inventory, vehicle list, allocations |
| Form state | React Hook Form | Create/edit forms — never touches Redux |
| Ephemeral driver GPS | `driverSlice` | `currentLocation` — updated by Send GPS Update, not an API entity |

---

## Store Structure

```
src/store/
  index.ts              # configureStore — combines all 5 reducers
  endpoints/
    index.ts            # plain `api` object with async fetch functions
  slices/
    orderSlice.ts       # admin orders UI state
    vehicleSlice.ts     # allocation calendar UI state
    driverSlice.ts      # active driver session state
    uiSlice.ts          # global sidebar + theme state
    authSlice.ts        # dev-only role switcher
```

---

## Redux Slices (UI State)

### orderSlice

Owns the admin orders list UI state.

| Field | Type | Purpose |
|---|---|---|
| selectedOrderId | `string \| null` | Order open in detail panel |
| statusFilter | `OrderStatus \| 'all'` | Active tab filter |
| searchQuery | `string` | Debounced search string |

### vehicleSlice

Owns the allocation calendar UI state.

| Field | Type | Purpose |
|---|---|---|
| conflictError | `string \| null` | Set when createAllocation returns 409; shown in ConflictBanner |
| selectedDate | `string` | ISO date string for the day currently shown in the calendar |
| pendingAllocation | `Partial<Allocation> \| null` | Legacy — was a confirm-before-save slot; unused in current implementation |
| selectedWeekStart | `string` | Legacy — was used for week-view navigation; unused in current implementation |
| viewMode | `'week' \| 'day'` | Legacy — was a layout toggle; unused in current implementation |

### driverSlice

Owns the active driver session state.

| Field | Type | Purpose |
|---|---|---|
| activeShift | `Shift \| null` | Set when driver starts a shift |
| currentLocation | `LatLng \| null` | Updated by Send GPS Update button |

### uiSlice

Owns global UI state shared across the app.

| Field | Type | Purpose |
|---|---|---|
| sidebarOpen | `boolean` | Admin desktop sidebar collapsed state |
| theme | `'light' \| 'dark'` | Persisted to localStorage, syncs `html.dark` |

### authSlice

Dev-only role switcher.

| Field | Type | Purpose |
|---|---|---|
| role | `'admin' \| 'driver'` | Toggles between admin and driver interfaces |

---

## Server Data Fetching

All server data is fetched with `useState` + `useEffect` inside page components. The `api` object in `src/store/endpoints/index.ts` is a plain object of async functions that call `fetch()`. MSW intercepts these `fetch()` calls in the browser.

```ts
// Typical pattern in a page component
const [orders, setOrders] = useState<Order[]>([])
const [loading, setLoading] = useState(true)

useEffect(() => {
  api.getOrders().then(setOrders).finally(() => setLoading(false))
}, [])
```

When multiple resources are needed, `Promise.all` loads them concurrently:

```ts
useEffect(() => {
  Promise.all([api.getVehicles(), api.getDrivers(), api.getAllocations({})])
    .then(([fetchedVehicles, fetchedDrivers, fetchedAllocations]) => {
      setVehicles(fetchedVehicles)
      setDrivers(fetchedDrivers)
      setAllocations(fetchedAllocations)
    })
    .finally(() => setLoading(false))
}, [])
```

There is no client-side cache. FleetMapPage polls `GET /api/vehicles/positions` every 30 seconds; all other pages re-fetch only after mutations.

---

## Dark Mode

Theme state lives in `uiSlice.theme`. The `setTheme` action persists to localStorage and calls `applyDarkClass(theme)` which adds/removes `class="dark"` on `document.documentElement`.

```ts
// uiSlice.ts
setTheme: (state, action: PayloadAction<Theme>) => {
  state.theme = action.payload
  localStorage.setItem('theme', action.payload)
  applyDarkClass(action.payload)
}
```

On app initialisation, `main.tsx` reads `localStorage.getItem('theme')` and dispatches `setTheme` to restore the user's preference.

Tailwind CSS reads the `dark` class on `<html>` to activate `dark:` prefixed utilities. shadcn/ui CSS variables in `src/index.css` are also scoped with `.dark { ... }`, so both the Tailwind utility system and the shadcn component tokens switch together from a single class toggle.

---

## Data Flow Example: Creating a Vehicle

```
Admin fills form → clicks Save
  → FormBuilder calls onSubmit(data)
    → Page calls api.createVehicle(data)
      → fetch POST /api/vehicles
        → MSW handler appends to in-memory array, returns 201
    → Page calls api.getVehicles()
      → fetch GET /api/vehicles
        → MSW returns updated array
    → setVehicles(updated) → component re-renders with new row
```

There is no cache invalidation step — the page re-fetches immediately after a successful mutation.
