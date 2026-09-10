import Photo from '@/components/photo'
import Icon from '@/components/icon'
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
          className="surface-press w-[224px] shrink-0 overflow-hidden text-left"
        >
          <Photo
            seed={festival.id} src={festival.image}
            kind={FESTIVAL_SCENES[i % FESTIVAL_SCENES.length]}
            className="h-[124px] w-full"
          >
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-ink-900/45 to-transparent" />
            {status && <FestivalTags status={status} onPhoto className="absolute left-2 top-2" />}
          </Photo>
          <div className="px-3 pb-3 pt-2.5">
            <p className="line-clamp-1 text-[14px] font-bold">{festival.title}</p>
            <p className="mt-1 text-[11.5px] font-semibold text-ink-500">
              {formatFestivalPeriod(festival)}
            </p>
            <p className="mt-1 line-clamp-1 text-[12px] text-ink-500">
              {festival.city} · {festival.place}
            </p>
            <p className="mt-1.5 flex items-center gap-0.5 text-[11.5px] font-bold text-brand-500">
              자세히 보기
              <Icon name="chevron-right" size={12} strokeWidth={2.4} />
            </p>
          </div>
        </button>
        )
      })}
    </HScroll>
  )
}
