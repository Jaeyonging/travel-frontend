import Photo from '@/components/photo'
import { FestivalTags, HScroll } from '@/components/ui'
import { festivalStatus, formatFestivalPeriod } from '@/lib/festival'
import { FESTIVAL_SCENES } from '../constants'
import type { Festival } from '@/types'

export interface FestivalCarouselProps {
  festivals: Festival[]
  /** 카드를 누르면 상세 시트를 엽니다 (몇 번째인지 함께 넘겨 일러스트를 맞춥니다) */
  onSelect: (festival: Festival, index: number) => void
}

/** 여행 기간과 겹치는 축제 캐러셀 */
export default function FestivalCarousel({ festivals, onSelect }: FestivalCarouselProps) {
  return (
    <HScroll>
      {festivals.map((festival, i) => {
        const status = festivalStatus(festival)
        return (
        <button
          key={festival.id}
          type="button"
          onClick={() => onSelect(festival, i)}
          className="pressable w-[232px] shrink-0 text-left"
        >
          <Photo
            seed={festival.id} src={festival.image}
            kind={FESTIVAL_SCENES[i % FESTIVAL_SCENES.length]}
            className="h-[146px] w-full overflow-hidden rounded-2xl"
          >
            {status && <FestivalTags status={status} onPhoto className="absolute left-2 top-2" />}
          </Photo>
          <div className="pt-2.5">
            <p className="text-[11.5px] font-extrabold tabular-nums text-brand-600">{formatFestivalPeriod(festival)}</p>
            <p className="mt-0.5 line-clamp-1 text-[14.5px] font-bold tracking-tight text-ink-900">{festival.title}</p>
            <p className="mt-0.5 line-clamp-1 text-[12px] text-ink-500">
              {festival.city} · {festival.place}
            </p>
          </div>
        </button>
        )
      })}
    </HScroll>
  )
}
