import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Icon from '@/components/icon'
import TripMap from '@/components/map'
import { Button, Chip, EmptyState } from '@/components/ui'
import { useToast } from '@/components/feedback'
import { AddPlaceSheet, PlaceCard, PlaceDetailSheet, PlaceRowSkeleton, usePlaceFilter, type CategoryFilter } from '@/features/places'
import { CATEGORY_META, CATEGORY_ORDER } from '@/lib/constants'
import { cn } from '@/lib/cn'
import { api } from '@/lib/api'
import { useCandidates, useCatalog } from '@/store'
import { ROUTES } from '@/app/routes'
import type { Place } from '@/types'

const CATEGORY_FILTERS: { id: CategoryFilter; label: string; dot?: string }[] = [
  { id: 'all', label: '전체' },
  ...CATEGORY_ORDER.map((id) => ({ id, label: CATEGORY_META[id].label, dot: CATEGORY_META[id].dot })),
]

const SORTS = [
  { id: 'city', label: '지역' },
  { id: 'name', label: '이름' },
  { id: 'sns', label: 'SNS' },
] as const

export default function ExplorePage() {
  const navigate = useNavigate()
  const { state } = useLocation() as { state?: { regionId?: string; petOnly?: boolean } }
  const toast = useToast()

  const { places, regions } = useCatalog()
  const { isCandidate, toggleCandidate } = useCandidates()
  // 홈의 권역 카드로 들어오면 그 권역, 탭으로 그냥 들어오면 강원도 전체
  const filter = usePlaceFilter(places, state?.regionId ?? 'all')
  // 홈 바로가기 '반려동물 동반'으로 들어오면 그 조건을 켠 채 시작
  useEffect(() => {
    if (state?.petOnly) filter.setPetOnly(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [detail, setDetail] = useState<Place | null>(null)
  const [mapMode, setMapMode] = useState(false)
  // 목록에 없는 곳 직접 찾아 담기 (카카오맵 검색)
  const [addOpen, setAddOpen] = useState(false)
  const typed = filter.query.trim()

  // 검색어는 한국관광공사 키워드 검색(searchKeyword2)도 실시간으로 불러, 카탈로그 검색 결과 앞에 합친다.
  // API 결과에도 지금 고른 권역·시군·분류·반려동물 필터를 똑같이 적용한다
  const [tourHits, setTourHits] = useState<{ q: string; places: Place[]; total: number } | null>(null)
  const [tourLoading, setTourLoading] = useState(false)
  useEffect(() => {
    if (typed.length < 2) { setTourHits(null); setTourLoading(false); return }
    let alive = true
    setTourLoading(true)
    const t = window.setTimeout(() => {
      api.searchTourPlaces(typed)
        .then((r) => { if (alive) setTourHits({ q: typed, places: r.places, total: r.total }) })
        .catch(() => { if (alive) setTourHits(null) })
        .finally(() => { if (alive) setTourLoading(false) })
    }, 400)
    return () => { alive = false; window.clearTimeout(t) }
  }, [typed])
  const result = useMemo(() => {
    const hits = tourHits && tourHits.q === typed ? tourHits.places : []
    const kept = hits.filter((p) =>
      (filter.regionId === 'all' || p.regionId === filter.regionId) &&
      (filter.city === 'all' || p.city === filter.city) &&
      (filter.category === 'all' || p.category === filter.category) &&
      (!filter.petOnly || p.pet),
    )
    if (!kept.length) return filter.result
    const seen = new Set(kept.map((p) => p.id))
    return [...kept, ...filter.result.filter((p) => !seen.has(p.id))]
  }, [filter.result, filter.regionId, filter.city, filter.category, filter.petOnly, tourHits, typed])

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

  const activeRegion = regions.find((r) => r.id === filter.regionId)

  // 전체 카탈로그가 수천 곳이라 한 번에 다 그리지 않고,
  // 목록 끝 감지(IntersectionObserver)로 스크롤에 따라 이어서 렌더링
  // 처음엔 24장, 이어 붙일 땐 12장씩(2열·3열 모두 줄이 딱 맞는다) — 한 번에 많이 붙일수록 그 순간 스크롤이 멈칫한다
  const PAGE_SIZE = 24
  const MORE_SIZE = 12
  const [limit, setLimit] = useState(PAGE_SIZE)
  // 필터·정렬·검색이 바뀌면 첫 결과부터 보이도록 맨 위로 (페이지가 줄어 어중간하게 튀는 대신 일관되게).
  // 결과 배열(result)이 아니라 조건 값으로 본다 — 장소 상세를 열면 '근처 가볼 만한 곳'이 카탈로그에 더해져
  // 조건은 그대로인데 배열만 새로 만들어지고, 그때마다 뒤 화면이 맨 위로 올라갔다
  const filterKey = [typed, filter.regionId, filter.city, filter.category, filter.petOnly, filter.sort].join('|')
  const firstRender = useRef(true)
  useEffect(() => {
    setLimit(PAGE_SIZE)
    if (firstRender.current) { firstRender.current = false; return }
    window.scrollTo({ top: 0 })
  }, [filterKey])
  const visiblePlaces = result.slice(0, limit)

  /*
   * 시군 묶음 — '지역' 정렬이고 시군을 따로 좁히지 않았을 때만 씁니다.
   * 이미 시군순으로 정렬돼 있어서, 화면에 그린 앞부분만 잘라도 묶음이 끊기지 않습니다.
   */
  const grouped = filter.sort === 'city' && filter.city === 'all'
  const cityTotals = useMemo(() => {
    if (!grouped) return new Map<string, number>()
    const m = new Map<string, number>()
    for (const p of result) m.set(p.city, (m.get(p.city) ?? 0) + 1)
    return m
  }, [grouped, result])
  const groups = useMemo(() => {
    if (!grouped) return []
    const out: { city: string; regionId: string; places: Place[] }[] = []
    for (const p of visiblePlaces) {
      const last = out[out.length - 1]
      if (last && last.city === p.city) last.places.push(p)
      else out.push({ city: p.city, regionId: p.regionId, places: [p] })
    }
    return out
  }, [grouped, visiblePlaces])

  /*
   * 시군 머리글은 필터 바 바로 아래에 붙어야 합니다.
   * 필터 바 높이는 시군 칩 줄이 있고 없고에 따라 달라져서 실제로 재 둡니다.
   */
  const [barHeight, setBarHeight] = useState(0)
  const barRef = useCallback((el: HTMLDivElement | null) => {
    barResizeRef.current?.disconnect()
    if (!el) return
    setBarHeight(el.offsetHeight)
    const ro = new ResizeObserver(() => setBarHeight(el.offsetHeight))
    ro.observe(el)
    barResizeRef.current = ro
  }, [])
  const barResizeRef = useRef<ResizeObserver | null>(null)
  useEffect(() => () => barResizeRef.current?.disconnect(), [])

  const sentinelRef = useCallback((el: HTMLDivElement | null) => {
    observerRef.current?.disconnect()
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        // 급하지 않은 갱신으로 돌려 스크롤·터치가 먼저 처리되게 한다
        if (entries[0].isIntersecting) startTransition(() => setLimit((prev) => prev + MORE_SIZE))
      },
      { rootMargin: '1200px 0px' }, // 끝에 닿기 전에 미리 로드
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

  // 카드(memo)에 늘 같은 함수를 넘기려고 최신 구현은 ref 에 둔다
  const toggleRef = useRef(handleToggle)
  toggleRef.current = handleToggle
  const onToggleCard = useCallback((place: Place) => toggleRef.current(place), [])

  return (
    <div>
      {/* 검색은 같이 스크롤되고, 필터 칩만 위에 붙어 따라옵니다 */}
      <div className="px-5 pb-3 pt-6">
        <h1 className="text-[26px] leading-tight text-ink-900">어디로 떠날까요?</h1>
        <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-white px-4 shadow-card transition focus-within:ring-2 focus-within:ring-brand-300">
          <Icon name="search" size={19} className="shrink-0 text-brand-600" />
          <input
            value={filter.query}
            onChange={(e) => filter.setQuery(e.target.value)}
            placeholder="장소, 시군, 키워드 검색"
            aria-label="장소 검색"
            className="h-[52px] w-full bg-transparent text-[16px] outline-none placeholder:text-[14.5px] placeholder:text-ink-500"
          />
          {filter.query && (
            <button type="button" onClick={() => filter.setQuery('')} aria-label="지우기" className="pressable-sm shrink-0 rounded-full bg-ink-50 p-1 text-ink-500">
              <Icon name="close" size={13} strokeWidth={2.6} />
            </button>
          )}
        </div>
        {typed.length >= 2 && (
          <p className="mt-1.5 px-1 text-[11.5px] text-ink-300" aria-live="polite">
            {tourLoading
              ? '실시간 검색 중…'
              : tourHits?.q === typed
                ? `실시간 검색 ${tourHits.total}곳 · 출처: ⓒ한국관광공사`
                : ''}
          </p>
        )}
      </div>

      <div
        ref={barRef}
        className="glass-bar sticky top-0 z-30 pt-2.5"
      >
        {cities.length > 1 && (
          <div className="no-scrollbar edge-fade flex gap-2 overflow-x-auto px-5">
            {activeRegion ? (
              // 홈의 권역 카드로 들어온 상태 — 누르면 권역을 풀고 18개 시군 전체로
              <Chip
                size="sm"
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
          <Chip size="sm" active={filter.petOnly} onClick={() => filter.setPetOnly(!filter.petOnly)}>
            <Icon name="paw" size={12} strokeWidth={2.2} />
            반려동물 동반
          </Chip>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-5 pb-1.5 pt-3.5">
        <p className="text-[12.5px] font-bold text-ink-700">
          <span className="text-[15px] font-extrabold text-ink-900">
            {result.length.toLocaleString()}
          </span>
          곳
          {filter.city !== 'all'
            ? ` · ${filter.city}`
            : filter.regionId !== 'all'
              ? ` · ${regions.find((r) => r.id === filter.regionId)?.name ?? ''}`
              : ''}
          {filter.petOnly && ' · 반려동물 동반'}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMapMode((v) => !v)}
            aria-pressed={mapMode}
            className={cn(
              'pressable flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-bold transition-colors duration-200',
              mapMode
                ? 'bg-brand-500 text-white'
                : 'bg-white text-ink-700 ring-1 ring-inset ring-ink-200',
            )}
          >
            <Icon name="pin" size={13} strokeWidth={2.3} />
            지도
          </button>
          {/* 정렬 — 흰 알약 안에서 한 칸만 칠해지는 세그먼트 */}
          <div className="flex rounded-lg bg-white p-[3px] ring-1 ring-inset ring-ink-200">
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => filter.setSort(s.id)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[11.5px] font-bold transition-colors duration-200',
                  filter.sort === s.id ? 'bg-brand-500 text-white' : 'text-ink-500 hover:text-ink-800',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="pb-3" />

      {/* 검색어가 있으면 결과가 있든 없든 '목록에 없는 곳' 길을 열어 둡니다 */}
      {typed.length >= 2 && result.length > 0 && (
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="pressable mx-5 mb-3 flex w-[calc(100%-2.5rem)] items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-left ring-1 ring-inset ring-ink-200"
        >
          <Icon name="plus" size={15} strokeWidth={2.3} className="shrink-0 text-brand-500" />
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-ink-700">
            ‘{typed}’ 카카오맵에서 찾기
          </span>
          <Icon name="chevron-right" size={14} className="shrink-0 text-ink-300" />
        </button>
      )}

      {mapMode && result.length > 0 && (
        <div className="relative mx-4 mb-3 overflow-hidden rounded-[20px] shadow-card ring-1 ring-inset ring-ink-900/5">
          <TripMap
            markers={result.slice(0, 80).map((place, i) => ({
              place,
              index: i + 1,
              color: regions.find((r) => r.id === place.regionId)?.color ?? '#1b4d3c',
              active: detail?.id === place.id,
            }))}
            height={340}
            showLabels
            onSelect={(id) => setDetail(result.find((p) => p.id === id) ?? null)}
          />
          <p className="absolute bottom-2 left-3 rounded-full bg-white/90 px-2 py-1 text-[10.5px] font-semibold text-ink-500 backdrop-blur">
            {result.length > 80 ? '상위 80곳' : `${result.length}곳`}
          </p>
        </div>
      )}

      {result.length > 0 ? (
        <>
          {grouped ? (
            /* 시군마다 제목을 붙이고 사진 격자로 — 제목은 스크롤에 붙어 지금 어느 시군인지 알려준다 */
            <div className="space-y-7 px-4">
              {groups.map((group) => (
                <section key={group.city}>
                  <div className="glass-bar sticky z-20 -mx-4 flex items-center gap-2 px-5 py-2.5" style={{ top: barHeight }}>
                    <h3 className="text-[18px] font-extrabold tracking-[-0.03em] text-ink-900">{group.city}</h3>
                    <span className="text-[12.5px] font-bold text-ink-300">
                      {(cityTotals.get(group.city) ?? group.places.length).toLocaleString()}곳
                    </span>
                    <button
                      type="button"
                      onClick={() => filter.setCity(group.city)}
                      className="pressable ml-auto shrink-0 rounded-full bg-brand-50 px-3 py-1.5 text-[11.5px] font-extrabold text-brand-600"
                    >
                      이 시군만
                    </button>
                  </div>
                  <ul className="mt-1 grid grid-cols-2 gap-3 tablet:grid-cols-3">
                    {group.places.map((place) => (
                      <li key={place.id} className="min-w-0">
                        <PlaceCard
                          width="full"
                          place={place}
                          saved={isCandidate(place.id)}
                          onToggle={onToggleCard}
                          onOpen={setDetail}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <ul className="stagger grid grid-cols-2 gap-3 px-4 tablet:grid-cols-3">
              {visiblePlaces.map((place) => (
                <li key={place.id} className="min-w-0">
                  <PlaceCard
                    width="full"
                    place={place}
                    saved={isCandidate(place.id)}
                    onToggle={onToggleCard}
                    onOpen={setDetail}
                  />
                </li>
              ))}
            </ul>
          )}
          {result.length > limit && (
            <div ref={sentinelRef} className="sheet mx-4 mt-3.5">
              <PlaceRowSkeleton rows={3} />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="찾는 장소가 없어요"
          description="카카오맵에서 찾아 직접 담을 수 있어요"
          action={
            <div className="flex flex-col items-center gap-2">
              <Button onClick={() => setAddOpen(true)}>
                <Icon name="search" size={16} strokeWidth={2.2} />
                {typed ? `‘${typed}’ 직접 찾아 담기` : '직접 찾아 담기'}
              </Button>
              <button
                type="button"
                onClick={() => navigate(ROUTES.home)}
                className="pressable px-3 py-2 text-[13px] font-bold text-brand-600"
              >
                SNS 링크로 찾기
              </button>
            </div>
          }
        />
      )}

      {/* 목록 끝 — 홈 푸터와 같은 색 띠로 마무리해 스크롤이 어디서 끝나는지 분명히 합니다 */}
      <p className="mt-6 border-t border-ink-200/60 bg-parchment px-6 py-6 text-[11.5px] text-ink-500">출처: ⓒ한국관광공사</p>

      <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
      <AddPlaceSheet open={addOpen} onClose={() => setAddOpen(false)} initialQuery={typed} />
    </div>
  )
}
