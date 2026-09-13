import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { CardSection, FestivalTags } from '@/components/ui'
import { approximateDistanceKm } from '@/lib/geo'
import { festivalStatus, formatFestivalPeriod, overlapsDates } from '@/lib/festival'
import type { Festival, Place } from '@/types'

/** 일정과 날짜가 겹치고, 일정 속 시군이거나 일정 장소에서 30km 안에서 열리는 축제 */
export function findTripFestivals(
  festivals: Festival[],
  places: Place[],
  startDate: string,
  endDate: string,
): Festival[] {
  const cities = new Set(places.map((p) => p.city))
  return festivals
    .filter((f) => overlapsDates(f, startDate, endDate))
    .filter(
      (f) =>
        cities.has(f.city) ||
        (typeof f.lat === 'number' &&
          typeof f.lng === 'number' &&
          places.some((p) => approximateDistanceKm(p, { lat: f.lat!, lng: f.lng! }) <= 30)),
    )
    .slice(0, 5)
}

export interface TripFestivalsProps {
  festivals: Festival[]
  onOpen: (festival: Festival) => void
}

/**
 * 일정 결과 화면의 '여행 기간에 열리는 축제'.
 * 축제는 홈에 따로 모여 있어서, 일정을 만든 사람이 날짜가 겹치는 축제를 스스로 찾아 대조해야 했다.
 */
export default function TripFestivals({ festivals, onOpen }: TripFestivalsProps) {
  if (festivals.length === 0) return null

  return (
    <section className="px-5 pt-4">
      <CardSection
        icon="sparkle"
        title="여행 기간에 열리는 축제"
        desc="일정 근처에서 날짜가 겹쳐요. 눌러서 자세히 보세요."
        right={<span className="text-[12px] font-bold text-ink-300">{festivals.length}</span>}
        bare
      >
        <ul className="divide-y divide-ink-100">
          {festivals.map((festival) => {
            const status = festivalStatus(festival)
            return (
              <li key={festival.id}>
                <button
                  type="button"
                  onClick={() => onOpen(festival)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-ink-50"
                >
                  <Photo
                    seed={festival.id}
                    src={festival.image}
                    alt={festival.title}
                    width={160}
                    kind="market"
                    className="h-12 w-12 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    {status && <FestivalTags status={status} />}
                    <p className="mt-0.5 line-clamp-1 text-[14px] font-bold tracking-tight">{festival.title}</p>
                    <p className="line-clamp-1 text-[11.5px] text-ink-500">
                      {formatFestivalPeriod(festival)} · {festival.city}
                    </p>
                  </div>
                  <Icon name="chevron-right" size={16} className="shrink-0 text-ink-300" />
                </button>
              </li>
            )
          })}
        </ul>
      </CardSection>
    </section>
  )
}
