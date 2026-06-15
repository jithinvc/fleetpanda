import { render, screen } from '@testing-library/react'
import StatusBadge from '../../shared/components/StatusBadge'

describe('StatusBadge', () => {
  it('renders Pending label for pending status', () => {
    render(<StatusBadge status="pending" />)
    expect(screen.getByText('Pending')).toBeInTheDocument()
  })
  it('renders correct label for each status', () => {
    const cases = [
      ['assigned',   'Assigned'],
      ['in_transit', 'In transit'],
      ['completed',  'Completed'],
      ['failed',     'Failed'],
    ] as const
    cases.forEach(([status, label]) => {
      const { unmount } = render(<StatusBadge status={status} />)
      expect(screen.getByText(label)).toBeInTheDocument()
      unmount()
    })
  })
  it('applies amber class for pending', () => {
    render(<StatusBadge status="pending" />)
    expect(screen.getByText('Pending').className).toContain('amber')
  })
  it('applies green class for completed', () => {
    render(<StatusBadge status="completed" />)
    expect(screen.getByText('Completed').className).toContain('green')
  })
  it('applies red class for failed', () => {
    render(<StatusBadge status="failed" />)
    expect(screen.getByText('Failed').className).toContain('red')
  })
  it('applies blue class for assigned', () => {
    render(<StatusBadge status="assigned" />)
    expect(screen.getByText('Assigned').className).toContain('blue')
  })
  it('applies indigo class for in_transit', () => {
    render(<StatusBadge status="in_transit" />)
    expect(screen.getByText('In transit').className).toContain('indigo')
  })
})
