import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { Badge } from '@/components/ui'
import { CATEGORY_META } from '@/lib/constants'
import { cn } from '@/lib/cn'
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
      className="group flex cursor-pointer items-center gap-3.5 px-4 py-3.5 transition-colors duration-200 hover:bg-parchment active:bg-ink-50"
    >
      <div className="relative shrink-0">
        <Photo
          seed={place.id} src={place.image} alt={place.name} width={320}
          kind={sceneOfPlace(place)}
          className="h-[82px] w-[82px] rounded-2xl ring-1 ring-inset ring-ink-900/5 transition-transform duration-300 ease-spring group-hover:scale-[1.03]"
        >
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-ink-900/35 to-transparent" />
        </Photo>
        {rank !== undefined && (
          <span className="absolute -left-1 -top-1 grid h-[22px] min-w-[22px] place-items-center rounded-full bg-brand-500 px-1 font-display text-[11px] font-extrabold text-white ring-2 ring-white">
            {rank}
          </span>
        )}
        <span
          className={cn(
            'absolute bottom-1 left-1 rounded-md px-1.5 py-[1px] text-[10px] font-bold backdrop-blur-sm',
            category.className,
          )}
        >
          {category.label}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        {label && (
          <p className="line-clamp-1 text-[10.5px] font-bold text-brand-400">{label}</p>
        )}
        <div className="flex items-center gap-1.5">
          <p className="line-clamp-1 text-[15px] font-bold tracking-tight">{name}</p>
          <VerifyChip level={place.verification} subtle />
        </div>
        <p className="mt-1 flex items-center gap-1 text-[12px] text-ink-500">
          <Icon name="pin" size={11} strokeWidth={2.2} className="shrink-0 text-ink-300" />
          {place.city}
          <span className="text-ink-200">·</span>
          <Icon name="clock" size={11} strokeWidth={2.2} className="shrink-0 text-ink-300" />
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
            <Badge className="bg-ink-900 text-white">
              <Icon name="play" size={9} strokeWidth={2.6} />
              SNS 추출
            </Badge>
          )}
        </div>
      </div>

      <SaveButton saved={saved} onToggle={onToggle} />
    </div>
  )
}
