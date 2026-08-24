import { useNavigate } from 'react-router-dom'
import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { Badge } from '@/components/ui'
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
      <div className="relative h-[220px] w-full overflow-hidden bg-ink-900">
        <div className="absolute inset-0 grid grid-cols-3 gap-0.5">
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
            <div className="grid grid-rows-2 gap-0.5">
              {covers.slice(1, 3).map((p) => (
                <Photo key={p.id} seed={p.id} src={p.image} width={320} alt={p.name} kind={sceneOfPlace(p)} className="h-full" />
              ))}
            </div>
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/25 to-ink-900/25" />

        <div className="absolute inset-x-0 top-0 flex h-14 items-center justify-between px-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="pressable-sm grid h-9 w-9 place-items-center rounded-full bg-ink-900/35 text-white backdrop-blur"
            aria-label="뒤로"
          >
            <Icon name="chevron-left" size={20} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={onShare}
            className="pressable-sm grid h-9 w-9 place-items-center rounded-full bg-ink-900/35 text-white backdrop-blur"
            aria-label="공유"
          >
            <Icon name="share" size={17} />
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-5">
          <Badge className="bg-white/20 text-white backdrop-blur">실제 도로 시간으로 짠 일정</Badge>
          <h1 className="mt-2 text-[21px] font-extrabold tracking-tight text-white">
            {itinerary.title}
          </h1>
          <p className="mt-1 text-[12.5px] font-semibold text-white/75">
            {formatDateRange(itinerary.startDate, itinerary.endDate)} ·{' '}
            {TRANSPORT_LABEL[itinerary.transport as TransportMode] ?? itinerary.transport} ·{' '}
            {COMPANION_LABEL[itinerary.companion as CompanionType] ?? itinerary.companion}
          </p>
        </div>
      </div>
    </div>
  )
}
