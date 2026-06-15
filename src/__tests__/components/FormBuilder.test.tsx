import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FormBuilder from '../../shared/components/FormBuilder'
import type { FieldConfig } from '../../shared/components/FormBuilder'

const textField: FieldConfig = { name: 'name', label: 'Full name', type: 'text', rules: { required: 'Name required' } }
const selectField: FieldConfig = {
  name: 'type', label: 'Type', type: 'select',
  options: [{ value: 'hub', label: 'Hub' }, { value: 'terminal', label: 'Terminal' }],
  rules: { required: 'Type required' },
}
const textareaField: FieldConfig = { name: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Add notes…' }
const checkboxField: FieldConfig = { name: 'isActive', label: 'Active', type: 'checkbox', placeholder: 'Is this active?' }

describe('FormBuilder — rendering', () => {
  it('renders a text input with label', () => {
    render(<FormBuilder fields={[textField]} onSubmit={jest.fn()} />)
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /full name/i })).toBeInTheDocument()
  })
  it('renders a select with options', () => {
    render(<FormBuilder fields={[selectField]} onSubmit={jest.fn()} />)
    expect(screen.getByRole('combobox')).toBeInTheDocument()
    expect(screen.getByText('Hub')).toBeInTheDocument()
    expect(screen.getByText('Terminal')).toBeInTheDocument()
  })
  it('renders a textarea with placeholder', () => {
    render(<FormBuilder fields={[textareaField]} onSubmit={jest.fn()} />)
    expect(screen.getByPlaceholderText('Add notes…')).toBeInTheDocument()
  })
  it('renders a checkbox with placeholder as label', () => {
    render(<FormBuilder fields={[checkboxField]} onSubmit={jest.fn()} />)
    expect(screen.getByRole('checkbox')).toBeInTheDocument()
    expect(screen.getByText('Is this active?')).toBeInTheDocument()
  })
  it('renders custom submitLabel', () => {
    render(<FormBuilder fields={[textField]} onSubmit={jest.fn()} submitLabel="Create hub" />)
    expect(screen.getByRole('button', { name: /create hub/i })).toBeInTheDocument()
  })
  it('disables submit when isSubmitting', () => {
    render(<FormBuilder fields={[textField]} onSubmit={jest.fn()} isSubmitting />)
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled()
  })
  it('populates fields from defaultValues', () => {
    render(<FormBuilder fields={[textField]} onSubmit={jest.fn()} defaultValues={{ name: 'East Hub' }} />)
    expect((screen.getByLabelText('Full name') as HTMLInputElement).value).toBe('East Hub')
  })
})

describe('FormBuilder — validation', () => {
  it('shows required error when text field empty on submit', async () => {
    const user = userEvent.setup()
    render(<FormBuilder fields={[textField]} onSubmit={jest.fn()} />)
    await user.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => expect(screen.getByText('Name required')).toBeInTheDocument())
  })
  it('shows required error for empty select on submit', async () => {
    const user = userEvent.setup()
    render(<FormBuilder fields={[selectField]} onSubmit={jest.fn()} />)
    await user.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => expect(screen.getByText('Type required')).toBeInTheDocument())
  })
  it('does not call onSubmit when validation fails', async () => {
    const user = userEvent.setup()
    const onSubmit = jest.fn()
    render(<FormBuilder fields={[textField]} onSubmit={onSubmit} />)
    await user.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => screen.getByText('Name required'))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('FormBuilder — submission', () => {
  it('calls onSubmit with typed value', async () => {
    const user = userEvent.setup()
    const onSubmit = jest.fn()
    render(<FormBuilder fields={[textField]} onSubmit={onSubmit} />)
    await user.type(screen.getByLabelText('Full name'), 'Downtown Hub')
    await user.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Downtown Hub' }), expect.anything()))
  })
  it('calls onSubmit with selected value', async () => {
    const user = userEvent.setup()
    const onSubmit = jest.fn()
    render(<FormBuilder fields={[selectField]} onSubmit={onSubmit} />)
    await user.selectOptions(screen.getByRole('combobox'), 'hub')
    await user.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ type: 'hub' }), expect.anything()))
  })
  it('calls onSubmit with checked checkbox value', async () => {
    const user = userEvent.setup()
    const onSubmit = jest.fn()
    render(<FormBuilder fields={[checkboxField]} onSubmit={onSubmit} />)
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ isActive: true }), expect.anything()))
  })
})
