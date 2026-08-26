import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { Badge } from '@/components/ui'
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
    <button
      type="button"
      onClick={onOpen}
      className="pressable relative w-full overflow-hidden rounded-2xl text-left"
    >
      <div className="relative h-[132px] w-full overflow-hidden bg-ink-900">
        <div className="absolute inset-0 grid grid-cols-3 gap-0.5">
          {first ? (
            <Photo seed={first.id} src={first.image} width={480} alt={first.name} kind={sceneOfPlace(first)} className={covers.length >= 3 ? 'col-span-2 h-full' : 'col-span-3 h-full'} />
          ) : (
            <Photo seed="trip-cover" kind="beach" mood="day" className="col-span-3 h-full" />
          )}
          {covers.length >= 3 && (
            <div className="grid grid-rows-2 gap-0.5">
              {covers.slice(1, 3).map((p) => (
                <Photo key={p.id} seed={p.id} src={p.image} width={320} alt={p.name} kind={sceneOfPlace(p)} className="h-full" />
              ))}
            </div>
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-ink-900/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4">
          <Badge className="bg-white/20 text-white backdrop-blur">
            {formatDday(itinerary.startDate)}
          </Badge>
          <p className="mt-1.5 text-[16px] font-extrabold text-white">{itinerary.title}</p>
          <p className="mt-0.5 text-[12px] font-semibold text-white/75">
            {formatShortDate(itinerary.startDate)} – {formatShortDate(itinerary.endDate)} · 장소{' '}
            {itinerary.summary.totalPlaces}곳 · 이동 {formatKm(itinerary.summary.totalDistanceKm)}
          </p>
        </div>
        <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/25 text-white backdrop-blur">
          <Icon name="chevron-right" size={18} strokeWidth={2.2} />
        </span>
      </div>
      <span className="sr-only">
        SNS 반영률 {formatPercent(itinerary.summary.snsPlaceRatio)}
      </span>
    </button>
  )
}
