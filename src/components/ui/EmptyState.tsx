import type { ReactNode } from 'react'
import type { IconName } from '@/components/icon'

export interface EmptyStateProps {
  icon?: IconName
  title: string
  description?: ReactNode
  action?: ReactNode
  /** 아래에 다른 내용이 이어질 때 세로 여백을 줄임 */
  compact?: boolean
}

/** 비어 있는 화면 — 먹선으로 그은 능선과 주홍 해 하나 */
export default function EmptyState({ icon = 'search', title, description, action, compact }: EmptyStateProps) {
  return (
    <div className={compact ? 'px-8 pb-8 pt-10 text-center' : 'px-8 py-16 text-center'}>
      <div className="relative mx-auto h-[96px] w-[168px] text-brand-500">
        <svg viewBox="0 0 168 96" className="h-full w-full" fill="none" aria-hidden="true">
          <circle cx="118" cy="34" r="13" fill="#ffcf5c" className="animate-float" />
          {/* 능선 — 선 하나로 */}
          <path d="M6 78 L46 34 L70 62 L92 40 L130 78" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          {/* 수평선과 흘러가는 길 */}
          <path d="M2 78 H166" stroke="currentColor" strokeWidth="1.6" />
          <path d="M14 90 H154" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2 7" className="animate-dash-flow" />
        </svg>
        <span className="sr-only">{icon}</span>
      </div>
      <p className="mt-6 text-[18px] font-extrabold tracking-[-0.03em]">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-[30ch] text-[13px] leading-relaxed text-ink-500">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
