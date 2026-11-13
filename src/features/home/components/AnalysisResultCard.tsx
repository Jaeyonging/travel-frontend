import Icon from '@/components/icon'
import Photo from '@/components/photo'
import { Button } from '@/components/ui'
import { sceneOfPlace } from '@/lib/scene'
import { splitPlaceName } from '@/lib/placeName'
import type { Place, SnsContent } from '@/types'

/** 미리보기에 띄우는 장소 썸네일 수 — 한 줄에 딱 맞습니다 */
const PREVIEW = 4

export interface AnalysisResultCardProps {
  content: SnsContent
  /** 이 콘텐츠에서 나온 장소 (카탈로그에서 찾은 것만) */
  places: Place[]
  /**
   * 예시 모드 — 아직 아무것도 분석하지 않은 사람에게
   * "넣으면 이렇게 나옵니다" 를 실물로 보여줍니다.
   */
  example?: boolean
  onOpenContent: () => void
  onOpenPlace: (place: Place) => void
  /** 예시 모드의 주 버튼 (이 영상으로 직접 돌려보기) */
  onPrimary: () => void
  primaryLabel: string
}

/** 분석 결과를 홈에서 크게 보여주는 구간 — 카드로 감싸지 않고 지면에 바로 놓는다 */
export default function AnalysisResultCard({
  content,
  places,
  example = false,
  onOpenContent,
  onOpenPlace,
  onPrimary,
  primaryLabel,
}: AnalysisResultCardProps) {
  const shown = places.slice(0, PREVIEW)
  const rest = places.length - shown.length

  return (
    <section className="px-4 pb-2 pt-7">
      <h2 className="px-1 text-[20px] leading-tight text-ink-900">{example ? '이 영상을 넣으면' : '내가 분석한 영상'}</h2>

      <div className="surface mt-3 p-3.5">
        <button type="button" onClick={onOpenContent} className="pressable flex w-full items-center gap-3 text-left">
          <span className="relative shrink-0">
            <img src={content.thumbnail} alt="" loading="lazy" className="h-[66px] w-[108px] rounded-xl object-cover" />
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-white/95 text-brand-600">
                <Icon name="play" size={12} strokeWidth={2.6} />
              </span>
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 block text-[13px] font-semibold leading-snug text-ink-700">{content.title}</span>
            <span className="eyebrow mt-1.5">{places.length}곳을 찾았어요</span>
          </span>
        </button>

        <div className="mt-3.5 grid grid-cols-4 gap-2">
          {shown.map((place, i) => {
            const isLast = i === shown.length - 1 && rest > 0
            const { name } = splitPlaceName(place.name)
            return (
              <button key={place.id} type="button" onClick={() => onOpenPlace(place)} className="pressable-sm text-left" aria-label={name}>
                <span className="relative block overflow-hidden rounded-xl">
                  <Photo
                    seed={place.id} src={place.image} alt={isLast ? '' : name} width={160}
                    kind={sceneOfPlace(place)}
                    className="aspect-square w-full"
                  />
                  {isLast && (
                    <span className="absolute inset-0 grid place-items-center bg-[#042822]/60 text-[14px] font-extrabold text-white">
                      +{rest}
                    </span>
                  )}
                </span>
                <span className="mt-1.5 line-clamp-1 block text-[11px] font-semibold text-ink-700">{isLast ? '더 보기' : name}</span>
              </button>
            )
          })}
        </div>

        <Button variant="soft" size="lg" full className="mt-3.5" onClick={onPrimary}>
          {primaryLabel}
        </Button>
      </div>
    </section>
  )
}
