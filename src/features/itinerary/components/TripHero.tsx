import { useNavigate } from 'react-router-dom'
import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { COMPANION_LABEL, TRANSPORT_LABEL } from '@/lib/constants'
import { formatDateRange } from '@/lib/format'
import { sceneOfPlace } from '@/lib/scene'
import { useCatalog } from '@/store'
import type { CompanionType, Itinerary, Place, TransportMode } from '@/types'

export interface TripHeroProps {
  itinerary: Itinerary
  onShare: () => void
}

/** 일정 상세 상단 히어로 */
export default function TripHero({ itinerary, onShare }: TripHeroProps) {
  const navigate = useNavigate()
  const { getPlace } = useCatalog()

  // 일정에 든 장소 중 실사진이 있는 곳을 표지로 (최대 3장: 큰 1장 + 작은 2장)
  const covers = itinerary.days
    .flatMap((d) => d.items)
    .map((it) => getPlace(it.placeId))
    .filter((p): p is Place => Boolean(p && p.image.startsWith('http')))
    .slice(0, 3)
  const first = covers[0]

  return (
    <div className="relative">
      <div className="relative h-[264px] w-full overflow-hidden rounded-b-[28px] bg-ink-900">
        <div className="absolute inset-0 grid grid-cols-3 gap-px">
          {first ? (
            <Photo
              seed={first.id}
              src={first.image}
              width={800}
              alt={first.name}
              kind={sceneOfPlace(first)}
              className={covers.length >= 3 ? 'col-span-2 h-full' : 'col-span-3 h-full'}
            />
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
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/90 via-ink-900/20 to-ink-900/20" />

        <div className="absolute inset-x-0 top-0 flex h-14 items-center justify-between px-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="pressable-sm grid h-9 w-9 place-items-center rounded-full bg-white text-ink-900"
            aria-label="뒤로"
          >
            <Icon name="chevron-left" size={20} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={onShare}
            className="pressable-sm grid h-9 w-9 place-items-center rounded-full bg-white text-ink-900"
            aria-label="공유"
          >
            <Icon name="share" size={17} />
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-5">
          <span className="inline-block rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
            실제 도로 시간으로 짠 일정
          </span>
          <h1 className="mt-2 text-[25px] leading-[1.25] text-white">
            {itinerary.title}
          </h1>
          <p className="mt-2 text-[12.5px] font-semibold tabular-nums text-white/80">
            {formatDateRange(itinerary.startDate, itinerary.endDate)} ·{' '}
            {TRANSPORT_LABEL[itinerary.transport as TransportMode] ?? itinerary.transport} ·{' '}
            {COMPANION_LABEL[itinerary.companion as CompanionType] ?? itinerary.companion}
          </p>
        </div>
      </div>
    </div>
  )
}
