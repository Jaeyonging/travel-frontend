import Icon from '@/components/icon'
import { cn } from '@/lib/cn'
import type { ItineraryWarning } from '@/types'

/** 권역 이탈·과밀 일정 등 AI가 감지한 경고 목록 */
export default function ItineraryWarnings({
  warnings,
  actionFor,
}: {
  warnings: ItineraryWarning[]
  /** 경고별 실제 동작 — 라벨이 있으면 버튼 표시 */
  actionFor?: (warning: ItineraryWarning) => { label: string; run: () => void } | null
}) {
  if (warnings.length === 0) return null

  return (
    <div className="space-y-2 px-5">
      {warnings.map((warning) => (
        <div
          key={warning.title}
          className={cn(
            // 흰 카드로 두면 본문과 섞여 그냥 지나칩니다. 색면으로 깔아 눈에 먼저 걸리게 합니다
            'flex gap-2.5 rounded-[18px] px-4 py-3.5 ring-1 ring-inset',
            warning.level === 'warn'
              ? 'bg-amber-50 ring-amber-100'
              : 'bg-brand-50 ring-brand-100',
          )}
        >
          <span
            className={cn(
              'mt-px grid h-6 w-6 shrink-0 place-items-center rounded-lg text-white',
              warning.level === 'warn' ? 'bg-amber-500' : 'bg-brand-500',
            )}
          >
            <Icon name={warning.level === 'warn' ? 'alert' : 'sparkle'} size={14} strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p
              className={cn(
                'text-[12.5px] font-extrabold',
                warning.level === 'warn' ? 'text-amber-700' : 'text-brand-700',
              )}
            >
              {warning.title}
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-ink-700">{warning.detail}</p>
            {(() => {
              const action = actionFor?.(warning)
              return action ? (
                <button
                  type="button"
                  onClick={action.run}
                  className="pressable mt-2 rounded-lg bg-white px-2.5 py-1.5 text-[11.5px] font-bold text-ink-900 ring-1 ring-inset ring-ink-200"
                >
                  {action.label}
                </button>
              ) : null
            })()}
          </div>
        </div>
      ))}
    </div>
  )
}
