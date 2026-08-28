import type { MouseEvent } from 'react'
import Icon from '@/components/icon'
import { cn } from '@/lib/cn'

export interface SaveButtonProps {
  saved: boolean
  onToggle: () => void
  tone?: 'light' | 'dark'
}

/** 후보함 담기/빼기 토글 버튼 */
export default function SaveButton({ saved, onToggle, tone = 'light' }: SaveButtonProps) {
  const handleClick = (e: MouseEvent) => {
    e.stopPropagation()
    onToggle()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={saved ? '담기 취소' : '담기'}
      aria-pressed={saved}
      className={cn(
        'pressable-sm grid h-9 w-9 place-items-center rounded-full transition-all duration-200',
        saved
          ? 'bg-brand-500 text-white shadow-glow'
          : tone === 'dark'
            ? 'bg-ink-900/45 text-white backdrop-blur active:bg-ink-900/65'
            : 'bg-white text-ink-500 ring-1 ring-inset ring-ink-200 hover:text-brand-500 hover:ring-brand-300 active:bg-brand-50',
      )}
    >
      <Icon name={saved ? 'check' : 'plus'} size={17} strokeWidth={2.4} />
    </button>
  )
}
