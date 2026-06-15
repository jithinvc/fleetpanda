import { useForm } from 'react-hook-form'
import type { RegisterOptions } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export interface FieldConfig {
  name: string; label: string
  type: 'text' | 'number' | 'select' | 'date' | 'textarea' | 'checkbox'
  options?: { value: string; label: string }[]
  placeholder?: string
  rules?: RegisterOptions
}

interface Props {
  fields: FieldConfig[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onSubmit: (data: any) => void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  defaultValues?: Record<string, any>
  isSubmitting?: boolean
  submitLabel?: string
  layout?: 'single' | 'two-col'
}

export default function FormBuilder({ fields, onSubmit, defaultValues, isSubmitting, submitLabel = 'Save', layout = 'single' }: Props) {
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues })

  const renderField = (field: FieldConfig) => {
    const error = (errors[field.name]?.message as string) ?? undefined
    return (
      <div key={field.name} className="space-y-1.5">
        {field.type !== 'checkbox' && <Label htmlFor={field.name}>{field.label}</Label>}
        {field.type === 'select' ? (
          <select
            id={field.name}
            {...register(field.name, field.rules)}
            className={cn(
              'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
              error && 'border-destructive focus-visible:ring-destructive'
            )}
          >
            <option value="">Select {field.label.toLowerCase()}…</option>
            {field.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ) : field.type === 'textarea' ? (
          <Textarea
            id={field.name}
            {...register(field.name, field.rules)}
            rows={3}
            placeholder={field.placeholder}
            className={cn('resize-none', error && 'border-destructive focus-visible:ring-destructive')}
          />
        ) : field.type === 'checkbox' ? (
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id={field.name}
              {...register(field.name, field.rules)}
              className="w-4 h-4 accent-primary rounded"
            />
            <Label htmlFor={field.name} className="font-normal text-muted-foreground">{field.placeholder || field.label}</Label>
          </div>
        ) : (
          <Input
            id={field.name}
            type={field.type}
            {...register(field.name, field.rules)}
            placeholder={field.placeholder}
            className={cn(error && 'border-destructive focus-visible:ring-destructive')}
          />
        )}
        {error && <p className="text-xs text-destructive" role="alert">{error}</p>}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={layout === 'two-col' ? 'grid grid-cols-1 lg:grid-cols-2 gap-4' : 'grid grid-cols-1 gap-4'}>
        {fields.map(renderField)}
      </div>
      <div className="mt-6 flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
