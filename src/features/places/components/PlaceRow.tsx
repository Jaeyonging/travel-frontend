import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { Badge } from '@/components/ui'
import { CATEGORY_META } from '@/lib/constants'
import { formatCount, formatMinutes } from '@/lib/format'
import { sceneOfPlace } from '@/lib/scene'
import { splitPlaceName } from '@/lib/placeName'
import type { Place } from '@/types'
import SaveButton from './SaveButton'
import VerifyChip from './VerifyChip'

export interface PlaceRowProps {
  place: Place
  saved: boolean
  onToggle: () => void
  onOpen: () => void
  rank?: number
}

/** 리스트용 장소 행 */
export default function PlaceRow({ place, saved, onToggle, onOpen, rank }: PlaceRowProps) {
  const category = CATEGORY_META[place.category]
  const { label, name } = splitPlaceName(place.name)

  return (
    <div
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      className="group relative flex cursor-pointer items-center gap-3.5 px-4 py-3 transition-colors duration-200 hover:bg-parchment active:bg-ink-50"
    >
      <div className="relative shrink-0">
        <Photo
          seed={place.id} src={place.image} alt={place.name} width={320}
          kind={sceneOfPlace(place)}
          className="h-[76px] w-[76px] rounded-xl ring-1 ring-inset ring-ink-900/5 transition-transform duration-300 ease-spring group-hover:scale-[1.03]"
        />
        {rank !== undefined && (
          <span className="absolute -left-1 -top-1 grid h-[22px] min-w-[22px] place-items-center rounded-full bg-brand-500 px-1 text-[11px] font-extrabold tabular-nums text-white ring-2 ring-white">
            {rank}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {label && (
          <p className="line-clamp-1 text-[10.5px] font-bold text-brand-400">{label}</p>
        )}
        <div className="flex items-center gap-1.5">
          <p className="line-clamp-1 text-[15px] font-bold tracking-tight">{name}</p>
          <VerifyChip level={place.verification} subtle />
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-[12px] text-ink-500">
          {/* 분류는 여기 점 하나로만 알려줍니다 (예전엔 색기둥·사진배지·칩점 세 번 반복했습니다) */}
          <span aria-hidden className="h-[6px] w-[6px] shrink-0 rounded-full" style={{ background: category.dot }} />
          {category.label}
          <span className="text-ink-200">·</span>
          {place.city}
          <span className="text-ink-200">·</span>
          {formatMinutes(place.stayMinutes)}
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          {place.rating > 0 && (
            <span className="flex items-center gap-0.5 text-[12px] font-bold">
              <Icon name="star" size={12} filled className="text-amber-500" />
              {place.rating.toFixed(1)}
              <span className="ml-0.5 font-medium text-ink-300">
                ({formatCount(place.reviewCount)})
              </span>
            </span>
          )}
          {place.source === 'sns' && (
            <Badge className="bg-ink-100 text-ink-700">
              <Icon name="play" size={9} strokeWidth={2.6} />
              SNS 추출
            </Badge>
          )}
          {place.pet && (
            <Badge className="bg-brand-50 text-brand-600">
              <Icon name="paw" size={10} strokeWidth={2.4} />
              반려동물
            </Badge>
          )}
        </div>
      </div>

      <SaveButton saved={saved} onToggle={onToggle} />
    </div>
  )
}
