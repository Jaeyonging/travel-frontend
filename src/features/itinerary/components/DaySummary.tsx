import Icon, { type IconName } from '@/components/icon'
import { cn } from '@/lib/cn'
import { formatKm, formatMinutes } from '@/lib/format'
import type { ItineraryDay } from '@/types'
import type { DayStats } from '../utils/stats'

export interface DaySummaryProps {
  day: ItineraryDay
  stats: DayStats
  reordering: boolean
  /** 없으면(공유받은 일정) 순서 변경 버튼을 숨김 */
  onToggleReorder?: () => void
  /** 이 날 첫 장소 시작 시각 */
  startTime?: string
  /** 시작 시각 바꾸기 (null = 원래대로). 없으면 표시만 */
  onChangeStart?: (time: string | null) => void
  startChanged?: boolean
  /** 여러 날짜짜리 일정인지 (하루짜리면 DAY 표기를 생략합니다) */
  multiDay?: boolean
}

interface Cell {
  label: string
  value: string
  icon: IconName
  /** 머무는 것과 이동하는 것을 색으로 나눕니다 */
  tone: 'stay' | 'move'
}

/** 하루 일정 요약 */
export default function DaySummary({
  day,
  stats,
  reordering,
  onToggleReorder,
  multiDay = true,
  startTime,
  onChangeStart,
  startChanged,
}: DaySummaryProps) {
  const START_OPTIONS = Array.from({ length: 19 }, (_, i) => { const m = 6 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` })
  const cells: Cell[] = [
    { label: '들르는 곳', value: `${stats.placeCount}곳`, icon: 'pin', tone: 'stay' },
    { label: '머무는 시간', value: formatMinutes(stats.stayMinutes), icon: 'clock', tone: 'stay' },
    { label: '이동 거리', value: formatKm(stats.distanceKm), icon: 'car', tone: 'move' },
    { label: '이동 시간', value: formatMinutes(stats.moveMinutes), icon: 'route', tone: 'move' },
  ]

  return (
    <section className="px-5 pt-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11.5px] font-bold text-ink-300">
            {multiDay ? `DAY ${day.day} · 이 날 하루만` : '일정 요약'}
          </p>
          <h2 className="mt-0.5 truncate text-[18px] font-extrabold tracking-tight">
            {day.label}
          </h2>
        </div>
        {onToggleReorder && (
          <button
            type="button"
            onClick={onToggleReorder}
            className={cn(
              'pressable flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2.5 text-[12.5px] font-extrabold transition',
              reordering ? 'bg-brand-500 text-white' : 'bg-ink-50 text-ink-700',
            )}
          >
            <Icon name={reordering ? 'check' : 'grip'} size={15} strokeWidth={2.3} />
            {reordering ? '완료' : '순서 변경'}
          </button>
        )}
      </div>

      {startTime && (
        <div className="mt-3 flex items-center gap-2">
          <Icon name="clock" size={14} className="text-ink-500" />
          <span className="text-[12.5px] font-semibold text-ink-700">이 날 시작</span>
          {onChangeStart ? (
            <label className="relative">
              <select
                value={START_OPTIONS.includes(startTime) ? startTime : ''}
                onChange={(e) => onChangeStart(e.target.value || null)}
                aria-label="시작 시각"
                className="appearance-none rounded-[10px] bg-paper py-1.5 pl-3 pr-7 text-[13px] font-bold text-ink-900 ring-1 ring-inset ring-ink-200"
              >
                {!START_OPTIONS.includes(startTime) && <option value="">{startTime}</option>}
                {START_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <Icon name="chevron-right" size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rotate-90 text-ink-500" />
            </label>
          ) : (
            <span className="text-[13px] font-bold">{startTime}</span>
          )}
          {startChanged && onChangeStart && (
            <button type="button" onClick={() => onChangeStart(null)} className="pressable text-[12px] font-semibold text-brand-600">
              원래대로
            </button>
          )}
        </div>
      )}

      <div className="surface mt-4 grid grid-cols-4 divide-x divide-ink-100 py-3.5">
        {cells.map((cell) => (
          <div key={cell.label} className="px-2 text-center first:pl-0 last:pr-0">
            <p
              className={cn(
                'flex items-center justify-center gap-1 text-[11px] font-semibold',
                cell.tone === 'move' ? 'text-brand-600' : 'text-ink-500',
              )}
            >
              <Icon name={cell.icon} size={12} strokeWidth={2} />
              {cell.label}
            </p>
            <p
              className={cn(
                'mt-1.5 whitespace-nowrap text-[15.5px] font-extrabold leading-none tracking-tight',
                cell.tone === 'move' ? 'text-brand-700' : 'text-ink-900',
              )}
            >
              {cell.value}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11.5px] text-ink-300">초록 칸은 장소 사이 이동, 회색 칸은 머무는 시간이에요.</p>
    </section>
  )
}
