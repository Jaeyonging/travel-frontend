import Photo from '@/components/photo'
import { HScroll } from '@/components/ui'
import { FESTIVAL_SCENES } from '../constants'
import type { Festival } from '@/types'

/** 여행 기간과 겹치는 축제 캐러셀 */
export default function FestivalCarousel({ festivals }: { festivals: Festival[] }) {
  return (
    <HScroll>
      {festivals.map((festival, i) => (
        <div key={festival.id} className="surface-press w-[224px] shrink-0 overflow-hidden">
          <Photo
            seed={festival.id} src={festival.image}
            kind={FESTIVAL_SCENES[i % FESTIVAL_SCENES.length]}
            className="h-[124px] w-full"
          >
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-ink-900/45 to-transparent" />
            {festival.matchedDate && (
              <span className="absolute left-2 top-2 rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-[0_4px_10px_-4px_rgba(168,108,31,.9)]">
                여행 기간과 겹쳐요
              </span>
            )}
          </Photo>
          <div className="px-3 pb-3 pt-2.5">
            <p className="line-clamp-1 text-[14px] font-bold">{festival.title}</p>
            <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-brand-50 px-1.5 py-0.5 text-[11.5px] font-bold text-brand-500">
              {festival.period}
            </p>
            <p className="mt-1 line-clamp-1 text-[12px] text-ink-500">
              {festival.city} · {festival.place}
            </p>
          </div>
        </div>
      ))}
    </HScroll>
  )
}
