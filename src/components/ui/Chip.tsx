import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface ChipProps {
  children: ReactNode
  active?: boolean
  size?: 'sm' | 'md'
  /** 권역 색 같은 앞머리 점 (선택) */
  dot?: string
  onClick?: () => void
}

/**
 * 필터 칩. 안 눌린 칩은 흰 알약 + 옅은 테두리, 눌린 칩은 민트로 채운다.
 */
export default function Chip({ children, active, size = 'md', dot, onClick }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'pressable inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold transition-colors duration-200',
        size === 'sm' ? 'px-3 py-[7px] text-[12.5px]' : 'px-3.5 py-[9px] text-[13.5px]',
        active
          ? 'bg-brand-500 text-white'
          : 'bg-white text-ink-700 ring-1 ring-inset ring-ink-200 hover:ring-ink-300 active:bg-ink-50',
      )}
    >
      {dot && (
        <span
          aria-hidden
          className={cn('h-[7px] w-[7px] shrink-0 rounded-full', active && 'ring-2 ring-white/40')}
          style={{ background: active ? '#ffffff' : dot }}
        />
      )}
      {children}
    </button>
  )
}
