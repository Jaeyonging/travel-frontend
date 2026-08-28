import type { ReactNode } from 'react'
import Icon from '@/components/icon'
import { useReveal } from '@/hooks/useReveal'
import { cn } from '@/lib/cn'

/**
 * 섹션 바탕 톤 — 화면 전체가 같은 종이색이면 스크롤할 때 구간이 구분되지 않습니다.
 * 성격이 다른 구간(축제=따뜻한 모래, 권역=숲)에만 폭 전체 띠를 깔아 리듬을 만듭니다.
 */
export type SectionTone = 'plain' | 'parchment' | 'sand' | 'forest'

const TONE: Record<SectionTone, string> = {
  plain: '',
  parchment: 'bg-parchment border-y border-ink-200/60',
  sand: 'bg-amber-50 border-y border-amber-100/80',
  forest: 'bg-brand-50 border-y border-brand-100 topo-soft',
}

export interface SectionProps {
  title: string
  /** 제목 위 작은 머리말 (예: 추천, 지금 강원도) */
  eyebrow?: string
  desc?: string
  action?: string
  onAction?: () => void
  /** 바탕 띠 색 (기본: 종이색 그대로) */
  tone?: SectionTone
  children: ReactNode
  className?: string
}

/** 피드 섹션 헤더 + 본문 */
export default function Section({
  title,
  eyebrow,
  desc,
  action,
  onAction,
  tone = 'plain',
  children,
  className,
}: SectionProps) {
  const { ref, shown } = useReveal<HTMLElement>()
  return (
    <section
      ref={ref}
      className={cn(
        'reveal',
        // 색 띠는 앞뒤 구간과 떨어져 보이도록 여백을 조금 더 줍니다
        tone === 'plain' ? 'py-7' : 'py-9',
        TONE[tone],
        shown && 'reveal-in',
        className,
      )}
    >
      <div className="mb-3.5 px-5">
        {eyebrow && (
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-400">
            <span aria-hidden className="h-[2px] w-4 rounded-full bg-amber-300" />
            {eyebrow}
          </p>
        )}
        <div className="flex items-baseline gap-3">
          <h2 className="min-w-0 flex-1 text-[20px] font-extrabold leading-tight text-ink-900 min-[380px]:text-[21px]">
            {title}
          </h2>
          {action && (
            <button
              type="button"
              onClick={onAction}
              className="pressable flex shrink-0 items-center gap-0.5 self-center rounded-full bg-white px-2.5 py-1.5 text-[12.5px] font-bold text-brand-500 ring-1 ring-inset ring-ink-200/70"
            >
              {action}
              <Icon name="chevron-right" size={13} strokeWidth={2.4} />
            </button>
          )}
        </div>
        {desc && <p className="mt-1.5 max-w-[38ch] text-[13px] leading-snug text-ink-500">{desc}</p>}
      </div>
      {children}
    </section>
  )
}
