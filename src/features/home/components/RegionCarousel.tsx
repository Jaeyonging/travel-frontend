import { useMemo } from 'react'
import Photo from '@/components/photo'
import { HScroll } from '@/components/ui'
import { thumb } from '@/lib/thumb'
import type { Place, Region } from '@/types'

const MOUNTAIN_REGIONS = new Set(['mountain', 'dmz'])
const REGION_ORDER = ['east-coast', 'metro-near', 'mountain', 'south-coast', 'dmz']
const MOSAIC_COUNT = 6

/** 권역 안의 실사진 장소를 고르게(도시별로 돌아가며) 6곳 뽑는다 — 관광지·문화시설 우선 */
function pickMosaic(places: Place[], region: Region): Place[] {
  // 코스/구간 안내판 같은 항목은 빼고, 이름이 짧은(= 대표 명소일 가능성이 높은) 관광지부터
  const pool = places
    .filter(
      (p) =>
        p.regionId === region.id &&
        p.image.startsWith('http') &&
        (p.category === 'attraction' || p.category === 'culture') &&
        !/코스|구간|\[|둘레길|올레|트레킹|등산로|주차장/.test(p.name),
    )
    .sort((a, b) => a.name.length - b.name.length)
  const byCity = new Map<string, Place[]>()
  for (const p of pool) (byCity.get(p.city) ?? byCity.set(p.city, []).get(p.city)!).push(p)
  const out: Place[] = []
  const cities = region.cities.filter((c) => byCity.has(c))
  let i = 0
  while (out.length < MOSAIC_COUNT && cities.some((c) => byCity.get(c)!.length)) {
    const list = byCity.get(cities[i % cities.length])!
    const next = list.shift()
    if (next) out.push(next)
    i++
  }
  return out
}

/** 권역별 탐색 진입 캐러셀 — 카드 썸네일은 그 권역 실사진 6장 모자이크 */
export default function RegionCarousel({
  regions,
  places,
  onSelect,
}: {
  regions: Region[]
  places: Place[]
  onSelect: (regionId: string) => void
}) {
  const mosaics = useMemo(
    () => Object.fromEntries(regions.map((r) => [r.id, pickMosaic(places, r)])),
    [regions, places],
  )

  const ordered = [...regions].sort(
    (a, b) => REGION_ORDER.indexOf(a.id) - REGION_ORDER.indexOf(b.id),
  )

  return (
    <HScroll>
      {ordered.map((region) => {
        const photos = mosaics[region.id] ?? []
        const count = places.filter((p) => p.regionId === region.id).length
        return (
          <button
            key={region.id}
            type="button"
            onClick={() => onSelect(region.id)}
            className="pressable group w-[204px] shrink-0 text-left"
          >
            <div className="relative h-[136px] w-full overflow-hidden rounded-[20px] bg-ink-100 shadow-card ring-1 ring-inset ring-ink-900/5">
              {photos.length >= 4 ? (
                <div className="grid h-full w-full grid-cols-3 grid-rows-2 gap-[2px]">
                  {photos.slice(0, MOSAIC_COUNT).map((p) => (
                    <img key={p.id} src={thumb(p.image, 160) ?? p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
                  ))}
                </div>
              ) : (
                <Photo
                  seed={region.id}
                  kind={MOUNTAIN_REGIONS.has(region.id) ? 'mountain' : 'beach'}
                  className="h-full w-full"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-ink-900/75 via-ink-900/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <p className="font-display text-[16px] font-extrabold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,.4)]">{region.name}</p>
                <p className="line-clamp-1 text-[11.5px] text-white/75">
                  {region.cities.join(' · ')} · {count.toLocaleString()}곳
                </p>
              </div>
            </div>
          </button>
        )
      })}
    </HScroll>
  )
}
