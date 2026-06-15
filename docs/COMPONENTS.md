# Component Hierarchy & Responsibilities

## App Bootstrap

### `src/main.tsx`
Entry point. Starts MSW worker (all environments), then mounts the React tree inside `StrictMode` → `Provider` (Redux store) → `RouterProvider`. Also mounts `Toaster` for global toast notifications.

### `src/router.tsx`
Defines the two top-level route trees (`/admin`, `/driver`) using React Router lazy loading. Every page is a separate dynamic import so only the active page bundle is fetched.

```
/                         → redirect to /admin/dashboard
/admin                    → AdminLayout
  /dashboard              → DashboardPage
  /map                    → FleetMapPage
  /orders                 → OrdersPage
  /allocation             → AllocationPage
  /inventory              → InventoryPage
  /products               → ProductsPage
  /hubs                   → HubsPage
  /drivers                → DriversPage
  /vehicles               → VehiclesPage
/driver                   → DriverLayout
  /shift                  → ShiftPage
  /map                    → DriverMapPage
  /history                → ShiftHistoryPage
```

---

## Admin Interface

### `src/admin/_layout/AdminLayout.tsx`
Top-level shell for all `/admin` routes. Renders `<Outlet>` inside the content area.

- **Desktop**: collapsible sidebar. Two nav groups — `OVERVIEW_NAV` (Dashboard, Fleet Map, Orders, Allocation, Inventory) and `MASTER_NAV` (Products, Hubs, Drivers, Vehicles). Toggle button dispatches `setSidebarOpen` to `uiSlice`.
- **Mobile**: hides sidebar, shows a bottom tab bar with the same nav items.
- Reads `sidebarOpen` from `state.ui`. Calls `useBreakpoint()` to switch between layouts.
- "Switch to driver view" button dispatches `setRole('driver')` to `uiSlice`.

### `src/admin/dashboard/DashboardPage.tsx`
Summary view. Fetches vehicles, orders, and hub inventory on mount. Derives four headline metrics locally:
- Active vehicles (vehicles with `status !== 'inactive'`)
- Orders today (orders whose date matches today)
- Completion rate (completed orders ÷ total today)
- Low-stock alerts (hub/product pairs below threshold)

Renders four `MetricCard` primitives, a recent-orders list (up to 6), and an inventory snapshot per hub.

### `src/admin/fleet-map/FleetMapPage.tsx`
Reads vehicle locations from the API on a **30-second interval** (`setInterval` in `useEffect`). Lazy-loads `MapContainer` via `React.lazy + Suspense`. Plots all vehicles as markers; clicking a marker shows a popup with registration and status. Reads `state.fleet.vehicles` for initial data; refreshes in place without a loading spinner after first load.

### `src/admin/orders/OrdersPage.tsx`
Lists all orders. Supports creating a new order (product, quantity, origin/destination hub, assigned driver) and assigning or re-assigning a vehicle. Shows order status badges.

### `src/admin/allocation/AllocationPage.tsx`
Resource-filtered allocation calendar built on `react-big-calendar`. Shows time-slot bookings per vehicle.

Sub-components (all in `src/admin/allocation/`):

| Component | Responsibility |
|---|---|
| `AllocationTopbar.tsx` | Date navigation arrows, "today" button, vehicle/driver filter dropdowns |
| `AllocationEventTile.tsx` | Colored event block inside the calendar; shows vehicle + time; red tint when conflicting |
| `ConflictBanner.tsx` | Red dismissable banner rendered above the calendar when overlapping allocations exist for the selected vehicle |
| `BookingModal.tsx` | Create/edit form for a single allocation: vehicle, driver, start/end datetime. Validates that end > start. Calls `allocationSlice` actions on save |

Reads and writes `state.allocation`. Conflict detection compares start/end ranges of bookings for the same vehicle.

### `src/admin/inventory/InventoryPage.tsx`
Hub-level stock table. Fetches hubs and products; renders one row per hub. Columns expand with a `StockBar` per active product showing current vs. capacity fill level.

Filters: text search on hub name/address, type dropdown (terminal/depot/hub), stock-level dropdown (all/critical/low/ok). Critical rows get a red background via `rowBg()`, low rows get amber.

### Master Data Pages (`src/admin/master-data/`)

#### `HubsPage.tsx` (custom)
Hub CRUD page. Diverges from the generic `EntityPage` pattern because hubs require per-product inventory and capacity fields that can't be modelled as a flat `fields` array.

Custom `HubForm` component inside the file manages two parallel state maps alongside react-hook-form:
- `inventory: Record<productId, number>` — current stock per product
- `capacity: Record<productId, number>` — max capacity per product

On submit, these are merged into the hub object. `key={editItem.id}` on `HubForm` forces a full remount (resetting local state) when the user switches between hubs in the edit modal.

Uses `React.Fragment key={product.id}` for per-product grid rows to satisfy React's key requirement without wrapping divs that would break the CSS grid.

#### `MasterDataPages.tsx`
Single file exporting three `EntityPage`-based CRUD pages and re-exporting `HubsPage`:

| Export | Entity | Notable behaviour |
|---|---|---|
| `ProductsPage` | `Product` | Shows active/inactive count in title; `isActive` toggle field; sorts active-first |
| `DriversPage` | `Driver` | Searchable by name or license number |
| `VehiclesPage` | `Vehicle` | Sorted by type then registration; capacity shown in litres |

All three delegate list rendering, searching, create/edit/delete modals entirely to `EntityPage`.

---

## Driver Interface

### `src/driver/_layout/DriverLayout.tsx`
Shell for all `/driver` routes. Constrained to `max-w-md` to simulate a mobile device frame.

- Header: driver selector `<select>` (dispatches `setSelectedDriver` to `driverSlice`), `ThemeToggle`.
- Bottom tab bar: Shift / Map / History (links to the three driver routes).
- `<Outlet>` renders the active page in the scrollable body area.

### `src/driver/shift/ShiftPage.tsx`
Primary driver workflow page.

- Fetches the driver's active/pending orders, available vehicles, and shift history on mount. Re-fetches when `selectedDriverId` changes.
- **Start shift**: vehicle selector + confirm button → calls `api.startShift`, dispatches `setActiveShift` to `driverSlice`.
- **Delivery cards**: one card per order in the active shift. Each card shows product, quantity, destination hub, status badge. "Mark complete" / "Mark failed" buttons call `api.updateOrderStatus`.
- **End shift**: "End shift" button calls `api.endShift`, dispatches `clearActiveShift`.
- Reads `state.driver.activeShift` and `state.driver.selectedDriverId`.

### `src/driver/map/DriverMapPage.tsx`
Shows the driver's current position and active delivery destination on a Leaflet map.

- Reads `state.driver.activeShift`, `state.driver.currentLocation`, `state.driver.selectedDriverId`.
- Lazy-loads `MapContainer` via `React.lazy`.
- If there is an `in_transit` order, shows only the destination hub as a marker and draws a route polyline.
- "Send GPS update" button calls `simulateGPSMovement()` (nudges current lat/lng toward destination), dispatches `updateLocation` to `driverSlice`, then calls `api.updateVehicleLocation`. Button is disabled when no active shift.

### `src/driver/history/ShiftHistoryPage.tsx`
Read-only list of completed shifts for the selected driver.

- Fetches shifts, vehicles, and orders in parallel on mount; re-fetches when `selectedDriverId` changes.
- Filters shifts to those with an `endedAt` value; sorts descending.
- Each card shows: date, vehicle registration + type, shift duration in minutes, completed count, failed count.
- Uses `SkeletonLoader` while loading; `EmptyState` when no past shifts exist.

---

## Shared Components

### `src/shared/components/EntityPage.tsx`
Generic page template for any list + CRUD flow. Accepts a typed generic `T extends { id: string }`.

Props:
- `title` — page heading
- `data`, `isLoading` — list content
- `columns` — `DataTable` column definitions (header, render cell, optional width)
- `fields` — `FormBuilder` field definitions for the create/edit form
- `onCreate`, `onUpdate`, `onDelete` — async callbacks
- `searchable` — optional `(item, query) => boolean` for built-in search box

Internally manages `showCreate`, `editItem`, `deleteItem` modals using local `useState`. Passes fields and callbacks to `FormBuilder` inside `Modal`.

### `src/shared/components/FormBuilder.tsx`
Renders a react-hook-form `<form>` from a declarative `fields` array. Supported field types: `text`, `number`, `select`, `textarea`, `checkbox`. Each field descriptor carries `name`, `label`, `type`, optional `placeholder`, `options` (for selects), and react-hook-form `rules` (validation). Exposes a `ref` so `EntityPage` can call `form.submit()` from a modal footer button outside the form element.

### `src/shared/components/DataTable.tsx`
Generic `<table>` with typed columns. Renders a header row from `columns[].header` and body rows via `columns[].renderCell(item)`. Optional `width` per column. Handles the empty state inline. No built-in sorting or pagination — callers sort data before passing it in.

### `src/shared/components/Modal.tsx`
Accessible dialog overlay. Renders a backdrop + centred card. Props: `open`, `onClose`, `title`, `children`, optional `footer` slot. Traps focus and closes on Escape key.

### `src/shared/components/MapContainer.tsx`
Leaflet map wrapper. Initialised once on mount — Leaflet mutates the DOM node directly, so re-initialisation is prevented by the intentional empty `useEffect` dependency array (`// eslint-disable-line react-hooks/exhaustive-deps`).

Props:
- `center`, `zoom` — initial viewport
- `driverLocation` — renders a distinct driver marker (blue)
- `hubs` — array of hub objects to render as markers (orange pins)
- `destinationId` — highlights the destination hub marker
- `showRoute` — draws a polyline from driver location to destination
- `darkMode` — switches tile layer to a dark CartoDB variant
- `height` — CSS height string, defaults to `400px`

Lazy-loaded everywhere it is used to keep it out of the initial JS bundle.

### `src/shared/components/ui.tsx`
Primitive display components with no business logic:

| Component | Props | Purpose |
|---|---|---|
| `MetricCard` | `title`, `value`, `icon`, optional `delta`, `trend` | KPI card with coloured icon well and optional trend indicator |
| `StockBar` | `current`, `capacity`, `unit` | Horizontal fill bar; red below 15%, amber below 30%, green above |
| `SkeletonLoader` | `variant` (`card`/`list`/`map`), `count` | Animated grey placeholder blocks while data loads |
| `ThemeToggle` | — | Sun/moon icon button; reads `state.ui.theme`, dispatches `setTheme`, calls `applyDarkClass()` |
| `EmptyState` | `title`, `description`, `icon` | Centred empty-state block for empty lists |

---

## Redux Store

Three slices manage cross-page state. Everything else (API data, loading flags) lives in component-local `useState`.

### `uiSlice` (`src/store/slices/uiSlice.ts`)
| Field | Type | Written by | Read by |
|---|---|---|---|
| `sidebarOpen` | `boolean` | `AdminLayout` toggle | `AdminLayout` |
| `role` | `'admin' \| 'driver'` | "Switch to driver view" button | `AdminLayout`, `DriverLayout` |
| `theme` | `'light' \| 'dark'` | `ThemeToggle` | `ThemeToggle`, `DriverMapPage` |

### `driverSlice` (`src/store/slices/driverSlice.ts`)
| Field | Type | Written by | Read by |
|---|---|---|---|
| `selectedDriverId` | `string` | `DriverLayout` header select | `ShiftPage`, `DriverMapPage`, `ShiftHistoryPage` |
| `activeShift` | `Shift \| null` | `ShiftPage` start/end actions | `ShiftPage`, `DriverMapPage` |
| `currentLocation` | `{ lat, lng } \| null` | `DriverMapPage` GPS update | `DriverMapPage` |

### `fleetSlice` (`src/store/slices/fleetSlice.ts`)
| Field | Type | Written by | Read by |
|---|---|---|---|
| `vehicles` | `Vehicle[]` | `FleetMapPage` polling | `FleetMapPage`, `DashboardPage` |

### `allocationSlice` (`src/store/slices/allocationSlice.ts`)
| Field | Type | Written by | Read by |
|---|---|---|---|
| `allocations` | `Allocation[]` | `BookingModal` save/delete | `AllocationPage`, `ConflictBanner`, `AllocationEventTile` |
