import type { ReactNode } from 'react'
import Icon from '@/components/icon'
import { useReveal } from '@/hooks/useReveal'
import { cn } from '@/lib/cn'

/**
 * 섹션 바탕 톤 — 화면 전체가 같은 바탕색이면 스크롤할 때 구간이 구분되지 않습니다.
 * 다만 띠에 색을 넣지는 않습니다. 예전엔 모래(앰버)·숲(초록) 띠를 깔아서
 * 홈을 내리면 노란 띠와 초록 띠가 번갈아 나와 색이 시끄러웠습니다.
 * 지금은 한 단계 눕힌 회색 면과 위아래 실선만으로 구간을 나눕니다.
 */
export type SectionTone = 'plain' | 'parchment' | 'sand' | 'forest'

const TONE: Record<SectionTone, string> = {
  plain: '',
  parchment: 'bg-parchment border-y border-ink-200',
  sand: 'bg-parchment border-y border-ink-200',
  forest: 'bg-parchment border-y border-ink-200',
}

export interface SectionProps {
  title: string
  action?: string
  onAction?: () => void
  /** 바탕 띠 (기본: 바탕색 그대로) */
  tone?: SectionTone
  children: ReactNode
  className?: string
}

/**
 * 피드 섹션 헤더 + 본문.
 * 제목 한 줄만 둔다 — 예전엔 머리말·제목·설명 3단이라 홈을 내리면 읽을 글이 끝없이 이어졌다(2026-10-04 피드백)
 */
export default function Section({
  title,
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
      className={cn('reveal', tone === 'plain' ? 'py-7' : 'py-8', TONE[tone], shown && 'reveal-in', className)}
    >
      <div className="mb-3.5 px-5">
        <div className="flex items-baseline gap-3">
          <h2 className="min-w-0 flex-1 text-[20px] font-extrabold leading-tight tracking-tight text-ink-900 min-[380px]:text-[21px]">
            {title}
          </h2>
          {action && (
            <button
              type="button"
              onClick={onAction}
              className="pressable -mr-1 flex shrink-0 items-center gap-0.5 self-center rounded-lg px-1 py-1 text-[13px] font-bold text-brand-500 active:bg-brand-50"
            >
              {action}
              <Icon name="chevron-right" size={13} strokeWidth={2.4} />
            </button>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}
