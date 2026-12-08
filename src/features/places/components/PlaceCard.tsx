import { memo } from 'react'
import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { CATEGORY_META } from '@/lib/constants'
import { sceneOfPlace } from '@/lib/scene'
import { splitPlaceName } from '@/lib/placeName'
import type { Place } from '@/types'
import SaveButton from './SaveButton'

export interface PlaceCardProps {
  place: Place
  saved: boolean
  /** 장소를 인자로 받는다 — 부모가 같은 함수를 계속 넘기면 다시 그리지 않는다(memo) */
  onToggle: (place: Place) => void
  onOpen: (place: Place) => void
  /** 가로 캐러셀에서는 고정 폭(px), 격자에서는 'full' */
  width?: number | 'full'
}

/** 사진이 주인공인 장소 카드(흰 카드 안에 사진 + 글) — 홈 캐러셀과 탐색 격자가 같이 쓴다 */
function PlaceCard({
  place,
  saved,
  onToggle,
  onOpen,
  width = 152,
}: PlaceCardProps) {
  const { label, name } = splitPlaceName(place.name)

  return (
    // 내부에 담기 버튼이 있어 button 중첩을 피합니다.
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(place)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(place)}
      style={width === 'full' ? undefined : { width }}
      className={`pressable group cursor-pointer overflow-hidden rounded-2xl bg-white text-left shadow-card ${width === 'full' ? 'h-full w-full min-w-0' : 'shrink-0'}`}
    >
      <div className="relative overflow-hidden">
        <Photo
          seed={place.id} src={place.image} alt={place.name} kind={sceneOfPlace(place)}
          className="aspect-[1/1.08] w-full transition-transform duration-500 ease-spring group-hover:scale-[1.04]"
        />
        <div className="absolute right-2 top-2">
          <SaveButton saved={saved} onToggle={() => onToggle(place)} tone="dark" />
        </div>
        {place.pet && (
          <span className="absolute bottom-2 right-2 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-brand-600" title="반려동물 동반">
            <Icon name="paw" size={12} strokeWidth={2.4} />
          </span>
        )}
        {place.source === 'sns' && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-ink-900/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
            <Icon name="play" size={10} strokeWidth={2.5} /> SNS
          </span>
        )}
      </div>

      <div className="px-3 pb-3 pt-2.5">
        <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-500">
          <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: CATEGORY_META[place.category].dot }} />
          <span className="truncate">
            {place.city} · {label ?? CATEGORY_META[place.category].label}
          </span>
        </p>
        <p className="mt-0.5 line-clamp-1 text-[14.5px] font-bold tracking-tight text-ink-900">{name}</p>
        {place.rating > 0 && (
          <p className="mt-0.5 flex items-center gap-0.5 text-[12px] font-bold text-ink-900">
            <Icon name="star" size={12} filled className="text-amber-500" />
            {place.rating.toFixed(1)}
          </p>
        )}
      </div>
    </div>
  )
}

/** 긴 목록(탐색 수백 장)에서 한 장 바뀔 때 전부 다시 그리지 않게 */
export default memo(PlaceCard)
