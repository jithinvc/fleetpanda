import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DataTable from '../../shared/components/DataTable'
import type { ColumnDef } from '../../shared/types'

jest.mock('../../shared/hooks', () => ({
  ...jest.requireActual('../../shared/hooks'),
  useBreakpoint: () => ({ isMobile: false, isTablet: false }),
}))

interface Item { id: string; name: string; score: number }

const cols: ColumnDef<Item>[] = [
  { key: 'name',  header: 'Name',  renderCell: r => <span>{r.name}</span>  },
  { key: 'score', header: 'Score', renderCell: r => <span>{r.score}</span> },
]

const makeData = (n: number): Item[] =>
  Array.from({ length: n }, (_, i) => ({ id: `item-${i}`, name: `Item ${i}`, score: i * 10 }))

describe('DataTable — rendering', () => {
  it('renders column headers', () => {
    render(<DataTable columns={cols} data={makeData(3)} />)
    expect(screen.getByText('Name')).toBeInTheDocument()
    expect(screen.getByText('Score')).toBeInTheDocument()
  })
  it('renders all row values', () => {
    render(<DataTable columns={cols} data={makeData(3)} />)
    expect(screen.getByText('Item 0')).toBeInTheDocument()
    expect(screen.getByText('Item 2')).toBeInTheDocument()
  })
  it('shows skeleton rows when loading', () => {
    const { container } = render(<DataTable columns={cols} data={[]} isLoading />)
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0)
    expect(screen.queryByText('Name')).not.toBeInTheDocument()
  })
  it('shows empty state message when data is empty', () => {
    render(<DataTable columns={cols} data={[]} emptyMessage="Nothing here" />)
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
  })
  it('shows default empty message', () => {
    render(<DataTable columns={cols} data={[]} />)
    expect(screen.getByText('No data found.')).toBeInTheDocument()
  })
})

describe('DataTable — interaction', () => {
  it('calls onRowClick with the row when a row is clicked', async () => {
    const user = userEvent.setup()
    const onRowClick = jest.fn()
    render(<DataTable columns={cols} data={makeData(3)} onRowClick={onRowClick} />)
    await user.click(screen.getByText('Item 1'))
    expect(onRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: 'item-1', name: 'Item 1' }))
  })
  it('does not crash when onRowClick is not provided', async () => {
    const user = userEvent.setup()
    render(<DataTable columns={cols} data={makeData(3)} />)
    await expect(user.click(screen.getByText('Item 0'))).resolves.not.toThrow()
  })
})

describe('DataTable — pagination', () => {
  it('shows pagination controls when data exceeds pageSize', () => {
    render(<DataTable columns={cols} data={makeData(12)} pageSize={5} />)
    expect(screen.getByLabelText('Next page')).toBeInTheDocument()
    expect(screen.getByLabelText('Previous page')).toBeInTheDocument()
  })
  it('does not show pagination when all data fits on one page', () => {
    render(<DataTable columns={cols} data={makeData(3)} pageSize={10} />)
    expect(screen.queryByLabelText('Next page')).not.toBeInTheDocument()
  })
  it('shows only the first page of results', () => {
    render(<DataTable columns={cols} data={makeData(12)} pageSize={5} />)
    expect(screen.getByText('Item 0')).toBeInTheDocument()
    expect(screen.queryByText('Item 5')).not.toBeInTheDocument()
  })
  it('navigates to the next page on click', async () => {
    const user = userEvent.setup()
    render(<DataTable columns={cols} data={makeData(12)} pageSize={5} />)
    await user.click(screen.getByLabelText('Next page'))
    expect(screen.queryByText('Item 0')).not.toBeInTheDocument()
    expect(screen.getByText('Item 5')).toBeInTheDocument()
  })
  it('previous page button is disabled on first page', () => {
    render(<DataTable columns={cols} data={makeData(12)} pageSize={5} />)
    expect(screen.getByLabelText('Previous page')).toBeDisabled()
  })
  it('next page button is disabled on last page', async () => {
    const user = userEvent.setup()
    render(<DataTable columns={cols} data={makeData(6)} pageSize={5} />)
    await user.click(screen.getByLabelText('Next page'))
    expect(screen.getByLabelText('Next page')).toBeDisabled()
  })
  it('shows count range in pagination footer', () => {
    render(<DataTable columns={cols} data={makeData(12)} pageSize={5} />)
    expect(screen.getByText('1–5 of 12')).toBeInTheDocument()
  })
})
