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

/**
 * 분석 결과를 홈에서 크게 보여주는 카드.
 *
 * 이 앱이 만들어 내는 것이 무엇인지는 결과를 봐야 압니다.
 * 예전엔 분석을 해도 홈에 남는 게 목록 한 줄뿐이라 기능이 커 보이지 않았습니다.
 */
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
    <section className="px-5 py-5">
      <div className="surface overflow-hidden">
        <div className="card-head">
          <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-500">
            <Icon name={example ? 'play' : 'sparkle'} size={15} strokeWidth={2.2} />
          </span>
          <h2 className="min-w-0 flex-1 text-[14.5px] font-extrabold tracking-tight text-ink-900">
            {example ? '이 영상을 넣으면' : '내가 분석한 영상'}
          </h2>
          {example && (
            <span className="shrink-0 rounded-md bg-ink-100 px-1.5 py-[2px] text-[11px] font-extrabold text-ink-700">
              예시
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenContent}
          className="pressable flex w-full items-center gap-3 px-4 pt-3.5 text-left"
        >
          <span className="relative shrink-0">
            <img
              src={content.thumbnail}
              alt=""
              loading="lazy"
              className="h-[54px] w-[86px] rounded-lg object-cover ring-1 ring-inset ring-ink-900/5"
            />
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-900/55 text-white backdrop-blur-sm">
                <Icon name="play" size={11} strokeWidth={2.6} />
              </span>
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 block text-[13px] font-bold leading-snug text-ink-900">
              {content.title}
            </span>
            <span className="mt-1 block text-[12px] font-bold text-brand-500">
              여기서 {places.length}곳을 찾았어요
            </span>
          </span>
        </button>

        {/* 뽑힌 장소를 사진으로 — 말로 설명하는 것보다 이게 빠릅니다 */}
        <div className="mt-3 grid grid-cols-4 gap-1.5 px-4">
          {shown.map((place, i) => {
            const isLast = i === shown.length - 1 && rest > 0
            const { name } = splitPlaceName(place.name)
            return (
              <button
                key={place.id}
                type="button"
                onClick={() => onOpenPlace(place)}
                className="pressable-sm relative overflow-hidden rounded-lg"
                aria-label={name}
              >
                <Photo
                  seed={place.id} src={place.image} alt={isLast ? '' : name} width={160}
                  kind={sceneOfPlace(place)}
                  className="aspect-square w-full ring-1 ring-inset ring-ink-900/5"
                />
                {isLast ? (
                  <span className="absolute inset-0 grid place-items-center bg-ink-900/60 text-[13px] font-extrabold text-white">
                    +{rest}
                  </span>
                ) : (
                  <>
                    <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink-900/80 to-transparent" />
                    <span className="absolute inset-x-1 bottom-1 line-clamp-1 text-[10px] font-bold text-white">
                      {name}
                    </span>
                  </>
                )}
              </button>
            )
          })}
        </div>

        <div className="p-4">
          <Button size="lg" full onClick={onPrimary}>
            {example && <Icon name="sparkle" size={17} strokeWidth={2.2} />}
            {primaryLabel}
          </Button>
        </div>
      </div>
    </section>
  )
}
