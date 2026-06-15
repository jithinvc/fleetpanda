import { Sun, Moon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { getStockLevel } from '../utils'
import { useTheme } from '../hooks'
import { STOCK_LEVEL_COLORS } from './constants'

interface StockBarProps { current: number; capacity: number; showLabel?: boolean; showLevel?: boolean }
export function StockBar({ current, capacity, showLabel = true, showLevel = false }: StockBarProps) {
  const level = getStockLevel(current, capacity)
  const pct = capacity > 0 ? Math.min(100, Math.round((current / capacity) * 100)) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-muted rounded-full h-1.5 min-w-0">
        <div className={`h-1.5 rounded-full transition-all ${STOCK_LEVEL_COLORS[level]}`} style={{ width: `${pct}%` }} />
      </div>
      {showLabel && <span className="text-xs text-muted-foreground whitespace-nowrap w-20 text-right">{current.toLocaleString()} L</span>}
      {showLevel && <span className={cn('text-xs font-medium', level === 'ok' ? 'text-green-600' : level === 'low' ? 'text-amber-600' : 'text-red-600')}>{level}</span>}
    </div>
  )
}

interface EmptyStateProps { title: string; description?: string; action?: React.ReactNode; icon?: React.ReactNode }
export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4 text-muted-foreground">
        {icon ?? <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>}
      </div>
      <h3 className="text-sm font-medium mb-1">{title}</h3>
      {description && <p className="text-sm text-muted-foreground mb-4">{description}</p>}
      {action}
    </div>
  )
}

interface SkeletonProps { variant?: 'row' | 'card' | 'metric' | 'map'; count?: number }
export function SkeletonLoader({ variant = 'row', count = 3 }: SkeletonProps) {
  const items = Array.from({ length: count })
  if (variant === 'metric') return <Skeleton className="h-20 w-full" />
  if (variant === 'map') return <Skeleton className="h-64 w-full" />
  if (variant === 'card') return (
    <div className="space-y-3">
      {items.map((_, index) => (
        <div key={index} className="p-4 border border-border rounded-lg space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
  return (
    <div className="space-y-2 p-1">
      {items.map((_, index) => (
        <div key={index} className="flex items-center gap-3 py-2 px-4">
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-5 w-16" />
        </div>
      ))}
    </div>
  )
}

interface ThemeToggleProps { size?: 'sm' | 'md' }
export function ThemeToggle({ size = 'md' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme()
  const sz = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'
  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
      {theme === 'dark' ? <Sun className={sz} /> : <Moon className={sz} />}
    </Button>
  )
}

interface MetricCardProps { label: string; value: string | number; sub?: string; variant?: 'default' | 'warning' | 'critical'; isLoading?: boolean }
export function MetricCard({ label, value, sub, variant = 'default', isLoading }: MetricCardProps) {
  const accent = { default: '', warning: 'border-l-4 border-l-amber-400', critical: 'border-l-4 border-l-red-500' }
  if (isLoading) return <Card><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
  return (
    <Card className={accent[variant]}>
      <CardContent className="p-4">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">{label}</p>
        <p className="text-2xl font-semibold">{value}</p>
        {sub && <p className={cn('text-xs mt-1', variant === 'warning' ? 'text-amber-600 dark:text-amber-400' : variant === 'critical' ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground')}>{sub}</p>}
      </CardContent>
    </Card>
  )
}
