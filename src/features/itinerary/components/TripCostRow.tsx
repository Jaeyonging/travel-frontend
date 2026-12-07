import { useMemo, useState } from 'react'
import Icon from '@/components/icon'
import { Sheet } from '@/components/ui'
import type { Itinerary, Place } from '@/types'
import { estimateTripCost, manWon } from '../utils/cost'

export interface TripCostRowProps {
  itinerary: Itinerary
  getPlace: (id: string) => Place | undefined
}

/** 예상 경비 한 줄 — 누르면 항목별 어림값 */
export default function TripCostRow({ itinerary, getPlace }: TripCostRowProps) {
  const [open, setOpen] = useState(false)
  const cost = useMemo(() => estimateTripCost(itinerary, getPlace), [itinerary, getPlace])
  if (!cost.high) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pressable surface mx-5 mt-4 flex w-[calc(100%-2.5rem)] items-center gap-3 px-4 py-3 text-left"
      >
        <span className="text-[12px] font-semibold text-ink-500">예상 경비</span>
        <span className="min-w-0 flex-1 text-[15px] font-extrabold tabular-nums tracking-tight text-ink-900">
          약 {manWon(cost.low)}~{manWon(cost.high)} 원
          <span className="ml-1.5 text-[12px] font-semibold text-ink-500">{cost.people}명</span>
        </span>
        <Icon name="chevron-right" size={16} className="shrink-0 text-ink-300" />
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title={`예상 경비 · ${cost.people}명`}>
        <div className="px-5 pb-6">
          <dl className="divide-y divide-ink-100 border-y border-ink-100">
            {cost.parts.map((p) => (
              <div key={p.label} className="flex items-baseline gap-3 py-3">
                <dt className="w-14 shrink-0 text-[13px] font-extrabold text-ink-900">{p.label}</dt>
                <dd className="min-w-0 flex-1 text-[12px] text-ink-500">{p.note}</dd>
                <dd className="shrink-0 text-[14px] font-extrabold tabular-nums text-ink-900">
                  {manWon(p.low)}~{manWon(p.high)} 원
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[12px] leading-relaxed text-ink-500">어림값이에요. 입장료와 통행료는 빠져 있어요.</p>
        </div>
      </Sheet>
    </>
  )
}
