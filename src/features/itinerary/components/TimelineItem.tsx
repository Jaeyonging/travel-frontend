import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { Badge } from '@/components/ui'
import { CATEGORY_META, SLOT_META } from '@/lib/constants'
import { sceneOfPlace } from '@/lib/scene'
import { placeTitle } from '@/lib/placeName'
import type { ItineraryItem, Place } from '@/types'
import { WEATHER_ICON, isWet, type HourWeather } from '../utils/weather'

export interface TimelineItemProps {
  item: ItineraryItem
  place: Place
  index: number
  color: string
  onOpen: () => void
  /** 없으면(공유받은 일정) 빼기 버튼을 숨김 */
  onExclude?: () => void
  /** 반려동물 동행 일정 — 동반 가능 여부를 배지로 */
  showPet?: boolean
  /** 이 장소에 도착하는 시각의 날씨 (예보가 있을 때만) */
  weather?: HourWeather
  /** 야외인데 비·눈 예보일 때 '실내로 바꾸기' (내 일정에서만) */
  onSwapIndoor?: () => void
  /** 그날 이 장소가 붐빌 것으로 예상되면 true (관광공사 집중률) */
  busy?: boolean
  /** 다녀온 곳 기록 버튼 (지난·오늘 일정, 로그인했을 때만). visited 는 남긴 별점(없으면 0) 또는 undefined(아직 안 남김) */
  onVisit?: () => void
  visited?: number
}

/** 일정 시간표의 한 줄 (시각 · 정거장 번호 · 장소) */
export default function TimelineItem({
  item,
  place,
  index,
  color,
  onOpen,
  onExclude,
  showPet = false,
  weather,
  onSwapIndoor,
  busy = false,
  onVisit,
  visited,
}: TimelineItemProps) {
  const slot = SLOT_META[item.slot]
  // 야외인데 그 시각에 비·눈이면 한 번만 알린다
  const wetOutdoor = weather && !place.indoor && isWet(weather.kind)

  return (
    <div
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      className="pressable flex cursor-pointer items-start gap-3 py-3"
    >
      {/* 번호 원은 카드 왼쪽 점선 위에 앉는다 (점선은 목록 ol 이 긋는다) */}
      <span
        className="relative z-[1] mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11.5px] font-extrabold text-white ring-4 ring-white"
        style={{ background: color }}
      >
        {index}
      </span>

      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-500">
          <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: CATEGORY_META[place.category].dot }} />
          {CATEGORY_META[place.category].label}
          {item.slot !== 'activity' && <span className="text-ink-700">· {slot.label}</span>}
          {place.source === 'sns' && <span className="text-brand-600">· SNS</span>}
        </p>
        <p className="mt-0.5 line-clamp-1 text-[16px] font-bold tracking-tight text-ink-900">{placeTitle(place.name)}</p>
        <p className="mt-0.5 text-[12.5px] font-semibold tabular-nums text-ink-700">
          {item.startTime}
          {item.endTime && ` – ${item.endTime}`}
        </p>
        {weather && (
          <p className="mt-0.5 flex items-center gap-1 text-[12px] font-semibold tabular-nums text-ink-500">
            <Icon name={WEATHER_ICON[weather.kind]} size={13} strokeWidth={2.1} />
            {Math.round(weather.temp)}°{weather.pop !== null && ` · 강수 ${weather.pop}%`}
          </p>
        )}
        {item.note && <p className="mt-0.5 line-clamp-1 text-[12px] text-ink-300">{item.note}</p>}
        {(item.recommended || showPet || wetOutdoor || busy || onVisit) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {item.recommended && <Badge className="bg-amber-50 text-amber-700">주변 추천</Badge>}
            {onVisit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onVisit()
                }}
                className={
                  visited !== undefined
                    ? 'pressable-sm inline-flex items-center gap-1 rounded-md bg-brand-50 px-1.5 py-0.5 text-[11.5px] font-extrabold text-brand-600'
                    : 'pressable-sm inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-extrabold text-ink-500 ring-1 ring-inset ring-ink-200'
                }
              >
                <Icon name="check" size={11} strokeWidth={2.6} />
                {visited !== undefined ? `다녀옴${visited ? ` ★${visited}` : ''}` : '다녀왔어요'}
              </button>
            )}
            {busy && <Badge className="bg-amber-50 text-amber-700">붐빔 예상</Badge>}
            {wetOutdoor && <Badge className="bg-amber-50 text-amber-700">야외 · {weather.kind === 'snow' ? '눈' : '비'} 예보</Badge>}
            {wetOutdoor && onSwapIndoor && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onSwapIndoor()
                }}
                className="pressable-sm rounded-md px-1.5 py-0.5 text-[11.5px] font-extrabold text-brand-600"
              >
                실내로 바꾸기
              </button>
            )}
            {showPet && (place.pet ? (
              <Badge className="bg-forest-50 text-forest-600">
                <Icon name="paw" size={10} strokeWidth={2.4} />
                동반 가능
              </Badge>
            ) : (
              <Badge className="bg-amber-50 text-amber-700">동반 확인 필요</Badge>
            ))}
          </div>
        )}
      </div>

      <Photo
        seed={place.id} src={place.image} alt={place.name} width={320}
        kind={sceneOfPlace(place)}
        className="h-[64px] w-[64px] shrink-0 overflow-hidden rounded-[14px]"
      />

      {onExclude && (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onExclude()
        }}
        aria-label={`${place.name} 일정에서 빼기`}
        className="pressable-sm -mr-1.5 grid h-8 w-7 shrink-0 self-center place-items-center rounded-lg text-ink-300 active:bg-ink-50"
      >
        <Icon name="trash" size={16} />
      </button>
      )}
    </div>
  )
}
