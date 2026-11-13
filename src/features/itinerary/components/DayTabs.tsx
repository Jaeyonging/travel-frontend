import { cn } from '@/lib/cn'
import type { ItineraryDay } from '@/types'

export interface DayTabsProps {
  days: ItineraryDay[]
  activeIndex: number
  onChange: (index: number) => void
}

export default function DayTabs({ days, activeIndex, onChange }: DayTabsProps) {
  return (
    <div className="glass-bar sticky top-0 z-30 mt-5 border-b border-ink-200">
      <div className="flex px-5" role="tablist">
        {days.map((day, i) => (
          <button
            key={day.day}
            type="button"
            role="tab"
            aria-selected={i === activeIndex}
            onClick={() => onChange(i)}
            className={cn(
              'pressable relative min-w-0 flex-1 py-3 pr-2 text-left transition-colors duration-200',
              i === activeIndex ? 'text-brand-600' : 'text-ink-300',
            )}
          >
            <p className="text-[11.5px] font-extrabold">DAY {day.day}</p>
            <p className="mt-0.5 truncate text-[15px] font-extrabold tracking-[-0.03em]">{day.label}</p>
            <p className="mt-0.5 text-[11px] font-semibold tabular-nums">{day.date.slice(5).replace('-', '.')}</p>
            <span
              className={cn(
                'absolute inset-x-0 -bottom-px h-[3px] origin-left rounded-full bg-brand-500 transition-transform duration-300 ease-spring',
                i === activeIndex ? 'scale-x-100' : 'scale-x-0',
              )}
            />
          </button>
        ))}
      </div>
    </div>
  )
}
