import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { CATEGORY_META } from '@/lib/constants'
import { sceneOfPlace } from '@/lib/scene'
import { placeTitle } from '@/lib/placeName'
import type { Place } from '@/types'

export interface AlternativePlacesProps {
  /** 일정에서 뺀 장소 — 이 자리를 대신할 곳을 보여준다 */
  removed: Place
  places: Place[]
  loading?: boolean
  /** 지금 넣는 중인 장소 (버튼을 잠근다) */
  replacingId?: string | null
  onAdd: (place: Place) => void
}

/** 일정에서 뺀 장소 근처의 대신 갈 만한 곳 — 누르면 그 자리에 넣고 시간을 다시 계산한다 */
export default function AlternativePlaces({ removed, places, loading, replacingId, onAdd }: AlternativePlacesProps) {
  if (!loading && places.length === 0) return null

  return (
    <div className="mx-5 mt-3 rounded-2xl bg-brand-50 p-4 ring-1 ring-inset ring-brand-100">
      <p className="flex items-center gap-1.5 text-[12.5px] font-extrabold text-brand-700">
        <Icon name="pin" size={14} />
        {placeTitle(removed.name)} 대신 여기는 어때요?
      </p>
      <p className="mt-1 text-[11.5px] text-ink-500">
        근처 관광공사 등록 장소예요. 넣으면 그 자리에 들어가고 시간이 다시 계산돼요.
      </p>

      <div className="mt-3 space-y-2">
        {loading && places.length === 0
          ? [0, 1, 2].map((i) => <div key={i} className="h-[64px] animate-pulse rounded-xl bg-white/70" />)
          : places.map((place) => {
              const busy = replacingId === place.id
              return (
                <div key={place.id} className="flex items-center gap-2.5 rounded-xl bg-white p-2.5">
                  <Photo
                    seed={place.id} src={place.image} width={160}
                    kind={sceneOfPlace(place)}
                    className="h-11 w-11 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[13px] font-bold">{placeTitle(place.name)}</p>
                    <p className="text-[11.5px] text-ink-500">
                      {place.city} · {CATEGORY_META[place.category].label}
                      {place.rating > 0 && ` · ★ ${place.rating.toFixed(1)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(replacingId)}
                    onClick={() => onAdd(place)}
                    className="pressable h-9 shrink-0 rounded-lg bg-brand-500 px-3.5 text-[12.5px] font-bold text-white disabled:opacity-60"
                  >
                    {busy ? '넣는 중…' : '넣기'}
                  </button>
                </div>
              )
            })}
      </div>
    </div>
  )
}
