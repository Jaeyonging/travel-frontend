import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Icon from '@/components/icon'
import TripMap from '@/components/map'
import { Button, Chip, EmptyState } from '@/components/ui'
import { useToast } from '@/components/feedback'
import { PlaceDetailSheet, PlaceRow, PlaceRowSkeleton, usePlaceFilter, type CategoryFilter } from '@/features/places'
import { CATEGORY_META, CATEGORY_ORDER } from '@/lib/constants'
import { cn } from '@/lib/cn'
import { useCandidates, useCatalog } from '@/store'
import { ROUTES } from '@/app/routes'
import type { Place } from '@/types'

/** 분류마다 색 점을 달아 목록이 한 덩어리로 보이지 않게 합니다 */
const CATEGORY_DOT: Record<string, string> = {
  attraction: '#3f7a63',
  food: '#f04452',
  cafe: '#c79a4b',
  culture: '#6f766f',
  stay: '#7fae93',
}

const CATEGORY_FILTERS: { id: CategoryFilter; label: string; dot?: string }[] = [
  { id: 'all', label: '전체' },
  ...CATEGORY_ORDER.map((id) => ({ id, label: CATEGORY_META[id].label, dot: CATEGORY_DOT[id] })),
]

const SORTS = [
  { id: 'name', label: '이름' },
  { id: 'sns', label: 'SNS' },
] as const

export default function ExplorePage() {
  const navigate = useNavigate()
  const { state } = useLocation() as { state?: { regionId?: string } }
  const toast = useToast()

  const { places, regions } = useCatalog()
  const { isCandidate, toggleCandidate } = useCandidates()
  // 홈의 권역 카드로 들어오면 그 권역, 탭으로 그냥 들어오면 강원도 전체
  const filter = usePlaceFilter(places, state?.regionId ?? 'all')
  const [detail, setDetail] = useState<Place | null>(null)
  const [mapMode, setMapMode] = useState(false)

  /*
   * 시군 칩은 항상 보여줍니다. 권역 이름(동해안권 등)은 여행을 자주 다니지 않으면
   * 어디가 어딘지 모르기 때문에, 권역을 고르지 않아도 강릉·속초를 바로 누를 수 있어야 합니다.
   * 권역을 고르면 그 권역의 시군만 남습니다.
   * 시군 목록은 권역 시드가 아니라 실제 장소 데이터에서 세기 때문에, 시드에 빠진 시군도 나옵니다.
   */
  const cities = useMemo(() => {
    const counts = new Map<string, { count: number; regionId: string }>()
    for (const p of places) {
      if (filter.regionId !== 'all' && p.regionId !== filter.regionId) continue
      const hit = counts.get(p.city)
      if (hit) hit.count += 1
      else counts.set(p.city, { count: 1, regionId: p.regionId })
    }
    return [...counts.entries()]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ko'))
  }, [places, filter.regionId])

  const regionColor = (id: string) => regions.find((r) => r.id === id)?.color
  const activeRegion = regions.find((r) => r.id === filter.regionId)

  // 전체 카탈로그가 수천 곳이라 한 번에 다 그리지 않고,
  // 목록 끝 감지(IntersectionObserver)로 스크롤에 따라 이어서 렌더링
  const PAGE_SIZE = 40
  const [limit, setLimit] = useState(PAGE_SIZE)
  // 필터·정렬·검색이 바뀌면 첫 결과부터 보이도록 맨 위로 (페이지가 줄어 어중간하게 튀는 대신 일관되게)
  const firstRender = useRef(true)
  useEffect(() => {
    setLimit(PAGE_SIZE)
    if (firstRender.current) { firstRender.current = false; return }
    window.scrollTo({ top: 0 })
  }, [filter.result])
  const visiblePlaces = filter.result.slice(0, limit)

  const sentinelRef = useCallback((el: HTMLDivElement | null) => {
    observerRef.current?.disconnect()
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setLimit((prev) => prev + PAGE_SIZE)
      },
      { rootMargin: '800px 0px' }, // 끝에 닿기 전에 미리 로드
    )
    io.observe(el)
    observerRef.current = io
  }, [])
  const observerRef = useRef<IntersectionObserver | null>(null)
  useEffect(() => () => observerRef.current?.disconnect(), [])

  const handleToggle = (place: Place) => {
    const wasSaved = isCandidate(place.id)
    toggleCandidate(place.id)
    toast(wasSaved ? '담은 곳에서 뺐어요' : '담은 곳에 추가했어요', wasSaved ? 'remove' : 'success')
  }

  return (
    <div>
      {/* 검색은 같이 스크롤되고, 필터 칩만 위에 붙어 따라옵니다 */}
      <div className="px-5 pb-3 pt-3">
        <div className="flex items-center gap-2.5 rounded-full bg-white px-4 shadow-[0_1px_2px_rgba(60,52,34,.06)] ring-1 ring-inset ring-ink-200 transition focus-within:ring-2 focus-within:ring-brand-300">
          <Icon name="search" size={18} className="shrink-0 text-brand-400" />
          <input
            value={filter.query}
            onChange={(e) => filter.setQuery(e.target.value)}
            placeholder="장소, 시군, 키워드 검색"
            aria-label="장소 검색"
            className="h-12 w-full bg-transparent text-[16px] outline-none placeholder:text-[15px] placeholder:text-ink-300"
          />
          {filter.query && (
            <button type="button" onClick={() => filter.setQuery('')} aria-label="지우기" className="pressable-sm shrink-0 rounded-full bg-ink-50 p-1 text-ink-500">
              <Icon name="close" size={13} strokeWidth={2.6} />
            </button>
          )}
        </div>
      </div>

      <div className="glass-bar sticky top-0 z-30 border-b border-ink-200/60 pt-2.5 shadow-[0_10px_20px_-18px_rgba(60,52,34,.6)]">
        {cities.length > 1 && (
          <div className="no-scrollbar edge-fade flex gap-2 overflow-x-auto px-5">
            {activeRegion ? (
              // 홈의 권역 카드로 들어온 상태 — 누르면 권역을 풀고 18개 시군 전체로
              <Chip
                size="sm"
                dot={activeRegion.color}
                active={filter.city === 'all'}
                onClick={() => filter.setRegionId('all')}
              >
                {activeRegion.name}
                <Icon name="close" size={12} strokeWidth={2.6} className="-mr-0.5 opacity-60" />
              </Chip>
            ) : (
              <Chip size="sm" active={filter.city === 'all'} onClick={() => filter.setCity('all')}>
                시군 전체
              </Chip>
            )}
            {cities.map((c) => (
              <Chip
                key={c.name}
                size="sm"
                dot={regionColor(c.regionId)}
                active={filter.city === c.name}
                onClick={() => filter.setCity(filter.city === c.name ? 'all' : c.name)}
              >
                {c.name}
                <span className={filter.city === c.name ? 'text-white/60' : 'text-ink-300'}>
                  {c.count.toLocaleString()}
                </span>
              </Chip>
            ))}
          </div>
        )}

        <div className="no-scrollbar edge-fade mt-2 flex gap-2 overflow-x-auto px-5 pb-3">
          {CATEGORY_FILTERS.map((c) => (
            <Chip
              key={c.id}
              size="sm"
              dot={c.dot}
              active={filter.category === c.id}
              onClick={() => filter.setCategory(c.id)}
            >
              {c.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-5 pb-1.5 pt-3.5">
        <p className="text-[12.5px] font-bold text-ink-700">
          <span className="font-display text-[15px] text-brand-500">
            {filter.result.length.toLocaleString()}
          </span>
          곳
          {filter.city !== 'all'
            ? ` · ${filter.city}`
            : filter.regionId !== 'all'
              ? ` · ${regions.find((r) => r.id === filter.regionId)?.name ?? ''}`
              : ''}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMapMode((v) => !v)}
            aria-pressed={mapMode}
            className={cn(
              'pressable flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-bold transition-all duration-200',
              mapMode
                ? 'bg-brand-500 text-white shadow-glow'
                : 'bg-white text-ink-700 ring-1 ring-inset ring-ink-200',
            )}
          >
            <Icon name="pin" size={13} strokeWidth={2.3} />
            지도
          </button>
          {/* 정렬 — 흰 알약 안에서 한 칸만 칠해지는 세그먼트 */}
          <div className="flex rounded-full bg-white p-[3px] ring-1 ring-inset ring-ink-200">
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => filter.setSort(s.id)}
                className={cn(
                  'rounded-full px-2.5 py-1 text-[11.5px] font-bold transition-colors duration-200',
                  filter.sort === s.id ? 'bg-ink-900 text-paper' : 'text-ink-300 hover:text-ink-700',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 어떤 순서로 보여주는지 한 줄로 밝혀 둡니다 */}
      <p className="px-5 pb-3 text-[11.5px] text-ink-300">
        {filter.sort === 'name' && '이름 가나다순이에요'}
        {filter.sort === 'sns' && '영상·블로그에서 찾은 곳을 먼저 보여드려요'}
      </p>

      {mapMode && filter.result.length > 0 && (
        <div className="relative mx-4 mb-3 overflow-hidden rounded-[20px] shadow-card ring-1 ring-inset ring-ink-900/5">
          <TripMap
            markers={filter.result.slice(0, 80).map((place, i) => ({
              place,
              index: i + 1,
              color: regions.find((r) => r.id === place.regionId)?.color ?? '#1b4d3c',
              active: detail?.id === place.id,
            }))}
            height={340}
            showLabels
            onSelect={(id) => setDetail(filter.result.find((p) => p.id === id) ?? null)}
          />
          <p className="absolute bottom-2 left-3 rounded-full bg-white/90 px-2 py-1 text-[10.5px] font-semibold text-ink-500 backdrop-blur">
            {filter.result.length > 80 ? '상위 80곳만 표시 · 검색이나 분류로 좁혀 보세요' : `${filter.result.length}곳 표시 · 핀을 누르면 상세`}
          </p>
        </div>
      )}

      {filter.result.length > 0 ? (
        <div className="sheet mx-4">
          <ul className="stagger divide-y divide-ink-100/70">
            {visiblePlaces.map((place) => (
              <li key={place.id}>
                <PlaceRow
                  place={place}
                  saved={isCandidate(place.id)}
                  onToggle={() => handleToggle(place)}
                  onOpen={() => setDetail(place)}
                />
              </li>
            ))}
          </ul>
          {filter.result.length > limit && (
            <div ref={sentinelRef} className="border-t border-ink-100/70">
              <PlaceRowSkeleton rows={3} />
            </div>
          )}
        </div>
      ) : (
        <EmptyState
          title="찾는 장소가 없어요"
          description="SNS 링크를 등록하면 새로운 장소를 추가할 수 있어요."
          action={
            <Button onClick={() => navigate(ROUTES.home)}>SNS 링크 등록하기</Button>
          }
        />
      )}

      {/* 목록 끝 — 홈 푸터와 같은 색 띠로 마무리해 스크롤이 어디서 끝나는지 분명히 합니다 */}
      <div className="mt-6 border-t border-ink-200/60 bg-parchment px-6 py-7">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-400">
          <span aria-hidden className="h-[2px] w-4 rounded-full bg-amber-300" />
          데이터 출처
        </p>
        <p className="mt-2 text-[11.5px] leading-relaxed text-ink-500">
          한국관광공사 국문 관광정보 서비스(TourAPI)에 등록된 강원도 장소예요. 매일 자정에 새로
          받아옵니다.
        </p>
      </div>

      <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
