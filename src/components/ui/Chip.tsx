import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface ChipProps {
  children: ReactNode
  active?: boolean
  size?: 'sm' | 'md'
  onClick?: () => void
}

export default function Chip({ children, active, size = 'md', onClick }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'pressable shrink-0 rounded-[10px] font-semibold transition-colors duration-200',
        size === 'sm' ? 'px-3 py-1.5 text-[13px]' : 'px-3.5 py-2 text-[14px]',
        active
          ? 'bg-ink-900 text-paper'
          : 'bg-white text-ink-700 ring-1 ring-inset ring-ink-200 hover:bg-ink-50 active:bg-ink-100',
      )}
    >
      {children}
    </button>
  )
}
