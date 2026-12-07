import Photo from '@/components/photo'
import { Sheet } from '@/components/ui'
import { CATEGORY_META } from '@/lib/constants'
import { sceneOfPlace } from '@/lib/scene'
import { placeTitle } from '@/lib/placeName'
import type { Place } from '@/types'

export interface IndoorSwapSheetProps {
  /** 바꿀 야외 장소 (null 이면 닫힘) */
  from: Place | null
  places: Place[]
  loading: boolean
  /** 지금 바꾸는 중인 장소 (버튼을 잠근다) */
  replacingId?: string | null
  onPick: (place: Place) => void
  onOpenDetail?: (place: Place) => void
  onClose: () => void
}

/** 비·눈 오는 날 — 야외 장소 근처의 실내 장소를 골라 그 자리에 넣는다 */
export default function IndoorSwapSheet({ from, places, loading, replacingId, onPick, onOpenDetail, onClose }: IndoorSwapSheetProps) {
  return (
    <Sheet open={Boolean(from)} onClose={onClose} title="근처 실내 장소">
      <div className="space-y-2 px-5 pb-6">
        {loading ? (
          [0, 1, 2].map((i) => <div key={i} className="h-[68px] animate-pulse rounded-2xl bg-ink-50" />)
        ) : places.length === 0 ? (
          <p className="py-8 text-center text-[13px] font-semibold text-ink-500">근처에 실내 장소가 없어요</p>
        ) : (
          places.map((place) => (
            <div key={place.id} className="flex items-center gap-3 border-b border-ink-100 py-2.5 last:border-0">
              <button type="button" onClick={() => onOpenDetail?.(place)} className="pressable flex min-w-0 flex-1 items-center gap-3 text-left">
                <Photo
                  seed={place.id} src={place.image} width={160}
                  kind={sceneOfPlace(place)}
                  className="h-12 w-12 shrink-0 overflow-hidden rounded-xl"
                />
                <span className="min-w-0">
                  <span className="line-clamp-1 text-[14px] font-bold text-ink-900">{placeTitle(place.name)}</span>
                  <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-500">
                    <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: CATEGORY_META[place.category].dot }} />
                    {place.city} · {CATEGORY_META[place.category].label}
                  </span>
                </span>
              </button>
              <button
                type="button"
                disabled={Boolean(replacingId)}
                onClick={() => onPick(place)}
                className="pressable h-9 shrink-0 rounded-lg bg-brand-500 px-3.5 text-[12.5px] font-bold text-white disabled:opacity-60"
              >
                {replacingId === place.id ? '바꾸는 중…' : '바꾸기'}
              </button>
            </div>
          ))
        )}
      </div>
    </Sheet>
  )
}
