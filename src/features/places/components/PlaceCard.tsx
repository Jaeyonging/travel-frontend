import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { CATEGORY_META } from '@/lib/constants'
import { sceneOfPlace } from '@/lib/scene'
import { splitPlaceName } from '@/lib/placeName'
import type { Place } from '@/types'
import SaveButton from './SaveButton'
import VerifyChip from './VerifyChip'

export interface PlaceCardProps {
  place: Place
  saved: boolean
  onToggle: () => void
  onOpen: () => void
  width?: number
}

/** 가로 캐러셀용 장소 카드 */
export default function PlaceCard({
  place,
  saved,
  onToggle,
  onOpen,
  width = 172,
}: PlaceCardProps) {
  const { label, name } = splitPlaceName(place.name)

  return (
    // 내부에 담기 버튼이 있어 button 중첩을 피합니다.
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      style={{ width }}
      className="surface-press group shrink-0 cursor-pointer overflow-hidden text-left"
    >
      <div className="relative">
        <Photo
          seed={place.id} src={place.image} alt={place.name} kind={sceneOfPlace(place)}
          className="h-[124px] w-full transition-transform duration-500 ease-spring group-hover:scale-[1.04]"
        >
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-ink-900/45 to-transparent" />
        </Photo>
        <div className="absolute right-2 top-2">
          <SaveButton saved={saved} onToggle={onToggle} tone="dark" />
        </div>
        {label && (
          <span className="absolute left-2 top-2 max-w-[62%] truncate rounded-md bg-white/85 px-1.5 py-0.5 text-[10px] font-bold text-brand-600 backdrop-blur">
            {label}
          </span>
        )}
        {place.source === 'sns' && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-ink-900/60 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur">
            <Icon name="play" size={10} strokeWidth={2.5} /> SNS
          </span>
        )}
      </div>

      <div className="px-3 pb-3 pt-2.5">
        <p className="line-clamp-1 text-[14px] font-bold tracking-tight">{name}</p>
        <p className="mt-0.5 line-clamp-1 text-[12px] text-ink-500">
          {place.city} · {CATEGORY_META[place.category].label}
        </p>
        <div className="mt-1.5 flex items-center gap-1.5">
          {place.rating > 0 && (
            <span className="flex items-center gap-0.5 text-[12px] font-bold text-ink-900">
              <Icon name="star" size={12} filled className="text-amber-500" />
              {place.rating.toFixed(1)}
            </span>
          )}
          <VerifyChip level={place.verification} />
        </div>
      </div>
    </div>
  )
}
