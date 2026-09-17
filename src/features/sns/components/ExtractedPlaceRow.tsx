import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { CATEGORY_META } from '@/lib/constants'
import { formatClock, formatMinutes } from '@/lib/format'
import { sceneOfPlace } from '@/lib/scene'
import { splitPlaceName } from '@/lib/placeName'
import { cn } from '@/lib/cn'
import { VerifyChip } from '@/features/places'
import type { Place, Verification } from '@/types'

export interface ExtractedPlaceRowProps {
  place: Place
  /** 이 분석에서의 확실도 — 없으면 장소 자체의 검증 상태 */
  level?: Verification
  /** 영상에서 이 장소가 나오는 시각(초)과 그 시점으로 여는 주소 */
  mention?: { sec: number; href: string }
  saved: boolean
  onToggle: () => void
  onOpen: () => void
}

/** 분석 결과 화면의 추출 장소 행 (검증 경고 포함) */
export default function ExtractedPlaceRow({
  place,
  level,
  mention,
  saved,
  onToggle,
  onOpen,
}: ExtractedPlaceRowProps) {
  const verification = level ?? place.verification
  const { label, name } = splitPlaceName(place.name)
  const category = CATEGORY_META[place.category]

  return (
    <div
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      className="group relative flex cursor-pointer gap-3.5 px-4 py-3.5 transition-colors duration-200 hover:bg-parchment active:bg-ink-50"
    >
      <Photo
        seed={place.id} src={place.image} alt={place.name} width={320}
        kind={sceneOfPlace(place)}
        className="h-[76px] w-[76px] shrink-0 rounded-xl ring-1 ring-inset ring-ink-900/5 transition-transform duration-300 ease-spring group-hover:scale-[1.03]"
      />

      <div className="min-w-0 flex-1">
        {label && (
          <p className="line-clamp-1 text-[10.5px] font-bold text-brand-400">{label}</p>
        )}
        <div className="flex items-center gap-1.5">
          <p className="line-clamp-1 text-[15px] font-bold tracking-tight">{name}</p>
          <VerifyChip level={verification} />
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-500">
          <span aria-hidden className="h-[6px] w-[6px] shrink-0 rounded-full" style={{ background: category.dot }} />
          {category.label}
          <span className="text-ink-200">·</span>
          {place.city}
          <span className="text-ink-200">·</span>
          체류 {formatMinutes(place.stayMinutes)}
        </p>
        <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-ink-500">{place.summary}</p>

        {mention && (
          <a
            href={mention.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-600"
          >
            <Icon name="play" size={11} strokeWidth={2.4} />
            영상 {formatClock(mention.sec)}쯤 나와요
          </a>
        )}

        {verification === 'needs_check' && (
          <p className="mt-1 flex items-center gap-1 text-[11.5px] font-semibold text-coral-600">
            <Icon name="alert" size={12} strokeWidth={2.2} />
            공공데이터에서 못 찾았어요. 확인 후 담아주세요
          </p>
        )}
        {verification === 'likely' && (
          <p className="mt-1 flex items-center gap-1 text-[11.5px] font-semibold text-amber-700">
            <Icon name="alert" size={12} strokeWidth={2.2} />
            이름이 비슷한 장소예요. 맞는 곳인지 확인해 주세요
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onToggle()
        }}
        className={cn(
          'pressable h-8 shrink-0 self-center rounded-full px-3.5 text-[12.5px] font-bold transition-all duration-200',
          saved
            ? 'bg-ink-50 text-ink-500 ring-1 ring-inset ring-ink-200'
            : 'bg-brand-500 text-white shadow-glow',
        )}
      >
        {saved ? '담김' : '담기'}
      </button>
    </div>
  )
}
