import { render, screen } from '@testing-library/react'
import { MetricCard, SkeletonLoader, StockBar, EmptyState } from '../../shared/components/ui'

// ── MetricCard ────────────────────────────────────────────────────────────────
describe('MetricCard', () => {
  it('renders label and numeric value', () => {
    render(<MetricCard label="Total vehicles" value={12} />)
    expect(screen.getByText('Total vehicles')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
  })
  it('renders string value', () => {
    render(<MetricCard label="Rate" value="94%" />)
    expect(screen.getByText('94%')).toBeInTheDocument()
  })
  it('renders sub text', () => {
    render(<MetricCard label="Orders" value={5} sub="3 pending" />)
    expect(screen.getByText('3 pending')).toBeInTheDocument()
  })
  it('does not render sub when omitted', () => {
    const { container } = render(<MetricCard label="X" value={0} />)
    expect(container.querySelectorAll('p').length).toBe(2) // label + value only
  })
  it('shows skeleton instead of value when loading', () => {
    const { container } = render(<MetricCard label="X" value={42} isLoading />)
    expect(screen.queryByText('42')).not.toBeInTheDocument()
    expect(container.querySelector('[class*="animate-pulse"]')).toBeInTheDocument()
  })
  it('applies warning border for warning variant', () => {
    const { container } = render(<MetricCard label="X" value={3} variant="warning" />)
    expect(container.firstElementChild?.className).toContain('amber')
  })
  it('applies critical border for critical variant', () => {
    const { container } = render(<MetricCard label="X" value={1} variant="critical" />)
    expect(container.firstElementChild?.className).toContain('red')
  })
})

// ── StockBar ──────────────────────────────────────────────────────────────────
describe('StockBar', () => {
  it('shows formatted quantity label by default', () => {
    render(<StockBar current={5000} capacity={10000} />)
    expect(screen.getByText('5,000 L')).toBeInTheDocument()
  })
  it('hides label when showLabel is false', () => {
    render(<StockBar current={5000} capacity={10000} showLabel={false} />)
    expect(screen.queryByText('5,000 L')).not.toBeInTheDocument()
  })
  it('shows stock level text when showLevel is true', () => {
    render(<StockBar current={500} capacity={10000} showLevel />)
    expect(screen.getByText('critical')).toBeInTheDocument()
  })
  it('shows ok level for healthy stock', () => {
    render(<StockBar current={8000} capacity={10000} showLevel />)
    expect(screen.getByText('ok')).toBeInTheDocument()
  })
  it('renders a progress bar element', () => {
    const { container } = render(<StockBar current={5000} capacity={10000} />)
    const bar = container.querySelector('[style*="width"]')
    expect(bar).toBeInTheDocument()
    expect(bar?.getAttribute('style')).toContain('50%')
  })
  it('caps bar at 100% even when current exceeds capacity', () => {
    const { container } = render(<StockBar current={15000} capacity={10000} />)
    const bar = container.querySelector('[style*="width"]')
    expect(bar?.getAttribute('style')).toContain('100%')
  })
})

// ── SkeletonLoader ────────────────────────────────────────────────────────────
describe('SkeletonLoader', () => {
  it('renders row variant skeletons', () => {
    const { container } = render(<SkeletonLoader variant="row" count={3} />)
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThanOrEqual(3)
  })
  it('renders card variant', () => {
    const { container } = render(<SkeletonLoader variant="card" count={2} />)
    // 2 cards × 2 skeletons each = 4 skeleton elements
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThanOrEqual(4)
  })
  it('renders map variant as a single tall block', () => {
    const { container } = render(<SkeletonLoader variant="map" />)
    const el = container.querySelector('[class*="animate-pulse"]')
    expect(el).toBeInTheDocument()
    expect(el?.className).toContain('h-64')
  })
})

// ── EmptyState ────────────────────────────────────────────────────────────────
describe('EmptyState', () => {
  it('renders title', () => {
    render(<EmptyState title="No orders found" />)
    expect(screen.getByText('No orders found')).toBeInTheDocument()
  })
  it('renders optional description', () => {
    render(<EmptyState title="Empty" description="Try adjusting your filters." />)
    expect(screen.getByText('Try adjusting your filters.')).toBeInTheDocument()
  })
  it('renders optional action', () => {
    render(<EmptyState title="Empty" action={<button>Create one</button>} />)
    expect(screen.getByRole('button', { name: /create one/i })).toBeInTheDocument()
  })
  it('renders custom icon', () => {
    render(<EmptyState title="Empty" icon={<span data-testid="custom-icon" />} />)
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument()
  })
})
