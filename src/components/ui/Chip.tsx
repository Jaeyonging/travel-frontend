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
 * 필터 칩. 안 눌린 칩은 흰 종이, 눌린 칩은 숲색 알약으로 확실히 갈라집니다.
 * (예전엔 배경과 같은 종이색이라 목록 위에서 칩이 보이지 않았습니다)
 */
export default function Chip({ children, active, size = 'md', dot, onClick }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'pressable inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold transition-all duration-200',
        size === 'sm' ? 'px-3 py-1.5 text-[13px]' : 'px-4 py-2 text-[14px]',
        active
          ? 'bg-brand-500 text-white shadow-glow'
          : 'bg-white text-ink-700 shadow-[0_1px_2px_rgba(60,52,34,.06)] ring-1 ring-inset ring-ink-200/80 hover:ring-ink-300 active:bg-ink-50',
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
