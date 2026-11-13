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
            'flex gap-2.5 rounded-2xl px-4 py-3.5',
            warning.level === 'warn' ? 'bg-amber-50' : 'bg-brand-50',
          )}
        >
          <span
            className={cn(
              'mt-px shrink-0',
              warning.level === 'warn' ? 'text-amber-600' : 'text-ink-900',
            )}
          >
            <Icon name={warning.level === 'warn' ? 'alert' : 'check'} size={16} strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p
              className={cn(
                'text-[13px] font-extrabold',
                warning.level === 'warn' ? 'text-amber-700' : 'text-ink-900',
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
                  className="pressable mt-2 rounded-full bg-white px-3 py-1.5 text-[11.5px] font-bold text-ink-900 shadow-card"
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
