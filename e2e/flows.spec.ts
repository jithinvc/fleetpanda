import { test, expect, type Page } from '@playwright/test'

class AllocationPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/admin/allocation')
    await this.page.waitForSelector('.rbc-time-content', { timeout: 8000 })
  }

  async goToTomorrow() {
    await this.page.getByRole('button', { name: /next day/i }).click()
    await this.page.waitForSelector('.rbc-time-content')
  }

  async clickSlot(resourceIndex: number, halfHourFromSix: number) {
    const col = this.page.locator('.rbc-day-slot').nth(resourceIndex)
    await col.locator('.rbc-time-slot').nth(halfHourFromSix).click()
  }

  events() { return this.page.locator('.rbc-event') }
  conflictEvents() { return this.page.locator('.rbc-event[style*="dc2626"]') }
}

// ── Orders ────────────────────────────────────────────────────────────────────

test.describe('orders', () => {
  test('shows order list and create modal', async ({ page }) => {
    await page.goto('/admin/orders')
    await expect(page.getByText('order-1')).toBeVisible({ timeout: 5000 })

    await page.getByRole('button', { name: /create order/i }).click()
    await expect(page.getByLabel(/destination/i)).toBeVisible()
  })
})

// ── Allocation calendar ───────────────────────────────────────────────────────

test.describe('allocation calendar', () => {
  test('shows a column per vehicle', async ({ page }) => {
    const cal = new AllocationPage(page)
    await cal.goto()
    await expect(page.getByText('TRK-101 · Tanker')).toBeVisible()
    await expect(page.getByText('TRK-103 · Articulated')).toBeVisible()
  })

  test("today's bookings are visible — TRK-101 has two back-to-back slots", async ({ page }) => {
    const cal = new AllocationPage(page)
    await cal.goto()
    await expect(cal.events().filter({ hasText: 'Ravi Shankar' })).toBeVisible({ timeout: 5000 })
    await expect(cal.events().filter({ hasText: 'Arjun Joshi' })).toBeVisible()
    await expect(cal.events().filter({ hasText: 'Priya Mehta' })).toBeVisible()
  })

  test('overlapping bookings on same vehicle show red', async ({ page }) => {
    const cal = new AllocationPage(page)
    await cal.goto()
    await cal.goToTomorrow()

    await expect(cal.events().filter({ hasText: 'Ravi Shankar' })).toBeVisible({ timeout: 5000 })
    await expect(cal.events().filter({ hasText: 'Suresh Nair' })).toBeVisible()
    expect(await cal.conflictEvents().count()).toBeGreaterThanOrEqual(2)
  })

  test("today's events are not marked as conflicts", async ({ page }) => {
    const cal = new AllocationPage(page)
    await cal.goto()
    await expect(cal.events().first()).toBeVisible({ timeout: 5000 })
    expect(await cal.conflictEvents().count()).toBe(0)
  })

  test('clicking an empty slot opens the booking modal', async ({ page }) => {
    const cal = new AllocationPage(page)
    await cal.goto()
    await cal.clickSlot(2, 20) // TRK-103, 16:00
    await expect(page.getByText('Book vehicle slot')).toBeVisible({ timeout: 3000 })
    await expect(page.getByLabel(/start time/i)).toBeVisible()
    await expect(page.getByLabel(/assign driver/i)).toBeVisible()
  })

  test('booking a slot creates a new event', async ({ page }) => {
    const cal = new AllocationPage(page)
    await cal.goto()
    const before = await cal.events().count()

    await cal.clickSlot(2, 22) // TRK-103, 17:00
    await page.getByText('Book vehicle slot').waitFor({ timeout: 3000 })
    await page.getByLabel(/assign driver/i).selectOption({ label: 'Kavitha Rao' })
    await page.getByRole('button', { name: /^book$/i }).click()

    await expect(page.getByText(/vehicle allocated/i)).toBeVisible({ timeout: 3000 })
    await expect(cal.events()).toHaveCount(before + 1, { timeout: 3000 })
  })

  test('hovering an event reveals delete — removing it updates the calendar', async ({ page }) => {
    const cal = new AllocationPage(page)
    await cal.goto()
    const before = await cal.events().count()

    const priyaEvent = cal.events().filter({ hasText: 'Priya Mehta' })
    await priyaEvent.hover()
    await priyaEvent.getByRole('button', { name: /remove allocation/i }).click()

    await expect(page.getByText(/allocation removed/i)).toBeVisible({ timeout: 3000 })
    await expect(cal.events()).toHaveCount(before - 1, { timeout: 3000 })
  })

  test('booking into an occupied time slot returns 409 with the conflicting window', async ({ page }) => {
    await page.goto('/admin/allocation')
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]

    const res = await page.evaluate(async (date: string) => {
      const r = await fetch('/api/allocations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vehicleId: 'vehicle-4', driverId: 'driver-5', date, startTime: '09:00', endTime: '11:00' }),
      })
      return { status: r.status, body: await r.json() }
    }, tomorrow)

    expect(res.status).toBe(409)
    expect(res.body.message).toMatch(/TRK-104/)
    expect(res.body.message).toMatch(/08:00.*13:00/)
  })

  test('back-to-back bookings on the same vehicle are allowed', async ({ page }) => {
    await page.goto('/admin/allocation')
    const today = new Date().toISOString().split('T')[0]

    const res = await page.evaluate(async (date: string) => {
      const r = await fetch('/api/allocations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vehicleId: 'vehicle-3', driverId: 'driver-5', date, startTime: '13:00', endTime: '14:00' }),
      })
      return r.status
    }, today)

    expect(res).toBe(201)
  })

  test('submitting a conflicting slot shows the error banner', async ({ page }) => {
    const cal = new AllocationPage(page)
    await cal.goto()
    await cal.goToTomorrow()
    await cal.events().first().waitFor({ timeout: 5000 })

    await cal.clickSlot(3, 6) // TRK-104, 09:00 — conflicts with Ravi 08:00–13:00
    await page.getByText('Book vehicle slot').waitFor({ timeout: 3000 })
    await page.getByLabel(/assign driver/i).selectOption({ index: 1 })
    await page.getByRole('button', { name: /^book$/i }).click()

    await expect(page.getByText(/already booked/i)).toBeVisible({ timeout: 3000 })
  })

  test('date label updates when navigating', async ({ page }) => {
    const cal = new AllocationPage(page)
    await cal.goto()

    const todayLabel    = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })
    const tomorrowLabel = new Date(Date.now() + 86400000).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })

    await expect(page.getByText(todayLabel)).toBeVisible()
    await cal.goToTomorrow()
    await expect(page.getByText(tomorrowLabel)).toBeVisible()
  })
})

// ── Inventory ─────────────────────────────────────────────────────────────────

test.describe('inventory', () => {
  test('shows hubs and highlights critical stock in red', async ({ page }) => {
    await page.goto('/admin/inventory')
    await expect(page.getByText('South Terminal')).toBeVisible({ timeout: 5000 })

    const southRow = page.locator('tr').filter({ hasText: 'South Terminal' })
    expect(await southRow.getAttribute('class')).toContain('red')
  })
})

// ── Driver shift ──────────────────────────────────────────────────────────────

test.describe('driver shift', () => {
  // driver-1 already has an active shift in seed data; driver-3 (Arjun) has
  // today's allocation but no shift yet, so "Start shift" is available.
  test('shift page shows start button for driver with allocation but no active shift', async ({ page }) => {
    await page.goto('/driver/shift')
    // Switch to Arjun Joshi who has today's allocation but no started shift
    await page.locator('select').first().selectOption('driver-3')
    await expect(page.getByRole('button', { name: /start shift/i })).toBeVisible({ timeout: 5000 })
  })
})

// ── Navigation ────────────────────────────────────────────────────────────────

test.describe('navigation', () => {
  test('sidebar links navigate correctly', async ({ page }) => {
    await page.goto('/admin/dashboard')
    await page.getByRole('link', { name: /orders/i }).first().click()
    expect(page.url()).toContain('/admin/orders')
  })

  test('switching to driver view redirects', async ({ page }) => {
    await page.goto('/admin/dashboard')
    await page.getByRole('button', { name: /driver view/i }).click()
    expect(page.url()).toContain('/driver')
  })
})

// ── Key workflows ─────────────────────────────────────────────────────────────

test.describe('workflow: admin creates order and allocates vehicle', () => {
  test('creates a new order with source and destination', async ({ page }) => {
    await page.goto('/admin/orders')
    await page.waitForSelector('table', { timeout: 5000 })
    const before = await page.locator('tbody tr').count()

    await page.getByRole('button', { name: /create order/i }).click()
    await expect(page.getByText('Create order')).toBeVisible({ timeout: 3000 })

    // Source, destination — pick second option to avoid duplicate source/dest
    await page.getByLabel(/^source/i).selectOption({ index: 1 })
    await page.getByLabel(/^destination/i).selectOption({ index: 2 })
    await page.getByLabel(/^product/i).selectOption({ index: 1 })
    await page.getByLabel(/quantity/i).fill('2500')
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]
    await page.getByLabel(/delivery date/i).fill(tomorrow)

    await page.getByRole('button', { name: /create order/i }).last().click()
    await expect(page.getByText(/order created/i)).toBeVisible({ timeout: 3000 })
    await expect(page.locator('tbody tr')).toHaveCount(before + 1, { timeout: 3000 })
  })

  test('assigns a driver to a pending order', async ({ page }) => {
    await page.goto('/admin/orders')
    await page.waitForSelector('table', { timeout: 5000 })

    // Click the first "Assign" action button visible
    const assignBtn = page.locator('button', { hasText: 'Assign' }).first()
    await assignBtn.waitFor({ timeout: 5000 })
    await assignBtn.click()

    await expect(page.getByText('Assign driver')).toBeVisible({ timeout: 3000 })
    // Pick any driver from the dropdown
    await page.locator('select').last().selectOption({ index: 1 })
    await page.getByRole('button', { name: /assign driver/i }).click()
    await expect(page.getByText(/driver assigned/i)).toBeVisible({ timeout: 3000 })
  })

  test('books a vehicle slot on the allocation calendar', async ({ page }) => {
    const cal = new AllocationPage(page)
    await cal.goto()
    const before = await cal.events().count()

    // Pick a fresh slot: TRK-102 (index 1) at a quiet afternoon time
    await cal.clickSlot(1, 18) // 15:00
    await page.getByText('Book vehicle slot').waitFor({ timeout: 3000 })
    await page.getByLabel(/assign driver/i).selectOption({ label: 'Kavitha Rao' })
    await page.getByRole('button', { name: /^book$/i }).click()

    await expect(page.getByText(/vehicle allocated/i)).toBeVisible({ timeout: 3000 })
    await expect(cal.events()).toHaveCount(before + 1, { timeout: 3000 })
  })
})

test.describe('workflow: driver starts shift and completes delivery', () => {
  // Uses Arjun Joshi (driver-3) who has today's allocation on vehicle-1 and
  // order-3 (status: assigned) — no active shift in seed so Start shift is available.
  test('starts shift, starts delivery, and completes it', async ({ page }) => {
    await page.goto('/driver/shift')

    // Select Arjun Joshi
    await page.locator('select').first().waitFor({ timeout: 5000 })
    await page.locator('select').first().selectOption('driver-3')

    // Wait for re-load; vehicle should show from today's allocation
    const startBtn = page.getByRole('button', { name: /start shift/i })
    await startBtn.waitFor({ timeout: 5000 })
    await startBtn.click()
    await expect(page.getByText(/shift started/i)).toBeVisible({ timeout: 3000 })

    // Should now see order-3 with "Start delivery"
    const startDelivery = page.getByRole('button', { name: /start delivery/i }).first()
    await startDelivery.waitFor({ timeout: 5000 })
    await startDelivery.click()
    await expect(page.getByText(/delivery started/i)).toBeVisible({ timeout: 3000 })

    // Complete the delivery
    const completeBtn = page.getByRole('button', { name: /^complete$/i }).first()
    await completeBtn.waitFor({ timeout: 5000 })
    await completeBtn.click()
    await expect(page.getByText(/delivery completed/i)).toBeVisible({ timeout: 3000 })
  })
})

test.describe('workflow: admin views fleet map and inventory', () => {
  test('fleet map renders with vehicle markers', async ({ page }) => {
    await page.goto('/admin/map')
    // Leaflet container should appear
    await expect(page.locator('.leaflet-container')).toBeVisible({ timeout: 10000 })
    // At least one vehicle marker should be visible (allocated vehicles only)
    await expect(page.locator('.leaflet-marker-icon').first()).toBeVisible({ timeout: 5000 })
  })

  test('fleet map filter controls work', async ({ page }) => {
    await page.goto('/admin/map')
    await expect(page.locator('.leaflet-container')).toBeVisible({ timeout: 10000 })

    // Open filters
    await page.getByRole('button', { name: /filters/i }).click()
    await expect(page.locator('select').first()).toBeVisible()

    // Clear filters button resets state
    await page.getByRole('button', { name: /clear/i }).click()
  })

  test('inventory page shows all hubs with stock bars', async ({ page }) => {
    await page.goto('/admin/inventory')
    await expect(page.getByText('South Terminal')).toBeVisible({ timeout: 5000 })
    await expect(page.getByText('North Terminal')).toBeVisible()
    await expect(page.getByText('Downtown Hub')).toBeVisible()

    // Metric cards are present
    await expect(page.getByText('Total locations')).toBeVisible()
    await expect(page.getByText(/low stock/i)).toBeVisible()
    await expect(page.getByText(/critical/i)).toBeVisible()
  })

  test('inventory search filters hub list', async ({ page }) => {
    await page.goto('/admin/inventory')
    await expect(page.getByText('South Terminal')).toBeVisible({ timeout: 5000 })

    await page.getByPlaceholder(/search hubs/i).fill('south')
    await expect(page.getByText('South Terminal')).toBeVisible()
    await expect(page.getByText('Downtown Hub')).not.toBeVisible()
  })
})
