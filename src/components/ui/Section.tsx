import type { ReactNode } from 'react'
import Icon from '@/components/icon'
import { useReveal } from '@/hooks/useReveal'
import { cn } from '@/lib/cn'

export interface SectionProps {
  title: string
  desc?: string
  action?: string
  onAction?: () => void
  children: ReactNode
  className?: string
}

/** 피드 섹션 헤더 + 본문 */
export default function Section({
  title,
  desc,
  action,
  onAction,
  children,
  className,
}: SectionProps) {
  const { ref, shown } = useReveal<HTMLElement>()
  return (
    <section ref={ref} className={cn('reveal py-7', shown && 'reveal-in', className)}>
      <div className="mb-3 px-5">
        <div className="flex items-center gap-3">
          <h2 className="shrink-0 text-[19px] font-extrabold leading-tight text-ink-900 min-[380px]:text-[20px]">{title}</h2>
          <span aria-hidden className="h-px flex-1 bg-ink-200" />
          {action && (
            <button
              type="button"
              onClick={onAction}
              className="pressable flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-brand-600"
            >
              {action}
              <Icon name="chevron-right" size={14} strokeWidth={2.2} />
            </button>
          )}
        </div>
        {desc && <p className="mt-1.5 text-[13px] leading-snug text-ink-500">{desc}</p>}
      </div>
      {children}
    </section>
  )
}
