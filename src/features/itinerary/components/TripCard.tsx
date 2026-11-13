import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { formatDday, formatShortDate } from '@/lib/format'
import { formatKm, formatPercent } from '@/lib/format'
import { sceneOfPlace } from '@/lib/scene'
import { useCatalog } from '@/store'
import type { Itinerary, Place } from '@/types'

export interface TripCardProps {
  itinerary: Itinerary
  onOpen: () => void
}

/** 홈·내 일정에서 쓰는 여행 요약 카드 — 표지는 일정 속 실제 장소 사진 */
export default function TripCard({ itinerary, onOpen }: TripCardProps) {
  const { getPlace } = useCatalog()
  const covers = itinerary.days
    .flatMap((d) => d.items)
    .map((it) => getPlace(it.placeId))
    .filter((p): p is Place => Boolean(p && p.image.startsWith('http')))
    .slice(0, 3)
  const first = covers[0]

  return (
    <button type="button" onClick={onOpen} className="surface-press w-full overflow-hidden text-left">
      <div className="relative h-[120px] w-full overflow-hidden bg-ink-100">
        <div className="absolute inset-0 grid grid-cols-3 gap-px">
          {first ? (
            <Photo seed={first.id} src={first.image} width={480} alt={first.name} kind={sceneOfPlace(first)} className={covers.length >= 3 ? 'col-span-2 h-full' : 'col-span-3 h-full'} />
          ) : (
            <Photo seed="trip-cover" kind="beach" mood="day" className="col-span-3 h-full" />
          )}
          {covers.length >= 3 && (
            <div className="grid grid-rows-2 gap-px">
              {covers.slice(1, 3).map((p) => (
                <Photo key={p.id} seed={p.id} src={p.image} width={320} alt={p.name} kind={sceneOfPlace(p)} className="h-full" />
              ))}
            </div>
          )}
        </div>
        <span className="absolute left-3 top-3 rounded-full bg-brand-500 px-2.5 py-1 text-[11.5px] font-extrabold tabular-nums text-white">
          {formatDday(itinerary.startDate)}
        </span>
      </div>

      <div className="px-4 pb-3.5 pt-3.5">
        <p className="text-[17px] font-extrabold leading-snug tracking-[-0.03em] text-ink-900">{itinerary.title}</p>
        <p className="mt-1 text-[12.5px] font-semibold tabular-nums text-ink-500">
          {formatShortDate(itinerary.startDate)} – {formatShortDate(itinerary.endDate)}
        </p>
      </div>

      <div className="mx-4 flex items-center border-t border-ink-100 py-3">
        <Stat label="장소" value={`${itinerary.summary.totalPlaces}곳`} />
        <Stat label="이동" value={formatKm(itinerary.summary.totalDistanceKm)} />
        <span className="ml-auto flex items-center gap-0.5 text-[12.5px] font-extrabold text-brand-600">
          일정 보기
          <Icon name="chevron-right" size={13} strokeWidth={2.4} />
        </span>
      </div>
      <span className="sr-only">SNS 반영률 {formatPercent(itinerary.summary.snsPlaceRatio)}</span>
    </button>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <span className="mr-5 block">
      <span className="block text-[10.5px] font-bold text-ink-300">{label}</span>
      <span className="block text-[14px] font-extrabold tabular-nums text-ink-900">{value}</span>
    </span>
  )
}
