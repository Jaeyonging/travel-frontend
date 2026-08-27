import { useCallback, useEffect, useRef, useState } from 'react'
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

const CATEGORY_FILTERS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  ...CATEGORY_ORDER.map((id) => ({ id, label: CATEGORY_META[id].label })),
]

const SORTS = [
  { id: 'recommend', label: '추천순' },
  { id: 'name', label: '이름순' },
  { id: 'sns', label: 'SNS 추출순' },
] as const

export default function ExplorePage() {
  const navigate = useNavigate()
  const { state } = useLocation() as { state?: { regionId?: string } }
  const toast = useToast()

  const { places, regions } = useCatalog()
  const { isCandidate, toggleCandidate } = useCandidates()
  const filter = usePlaceFilter(places, state?.regionId ?? 'east-coast')
  const [detail, setDetail] = useState<Place | null>(null)
  const [mapMode, setMapMode] = useState(false)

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
      <header className="sticky top-0 z-30 bg-paper/95 pt-3 backdrop-blur-md">
        <div className="px-5">
          <div className="flex items-center gap-2 rounded-2xl bg-white px-3.5 ring-1 ring-inset ring-ink-200">
            <Icon name="search" size={18} className="text-ink-300" />
            <input
              value={filter.query}
              onChange={(e) => filter.setQuery(e.target.value)}
              placeholder="장소, 시군, 키워드 검색"
              aria-label="장소 검색"
              className="h-11 w-full bg-transparent text-[14px] outline-none placeholder:text-ink-300"
            />
            {filter.query && (
              <button type="button" onClick={() => filter.setQuery('')} aria-label="지우기">
                <Icon name="close" size={16} className="text-ink-300" />
              </button>
            )}
          </div>
        </div>

        <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto px-5">
          <Chip
            size="sm"
            active={filter.regionId === 'all'}
            onClick={() => filter.setRegionId('all')}
          >
            전체 권역
          </Chip>
          {regions.map((region) => (
            <Chip
              key={region.id}
              size="sm"
              active={filter.regionId === region.id}
              onClick={() => filter.setRegionId(region.id)}
            >
              {region.name}
            </Chip>
          ))}
        </div>

        <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto px-5 pb-3">
          {CATEGORY_FILTERS.map((c) => (
            <Chip
              key={c.id}
              size="sm"
              active={filter.category === c.id}
              onClick={() => filter.setCategory(c.id)}
            >
              {c.label}
            </Chip>
          ))}
        </div>
        <div className="h-px bg-ink-100" />
      </header>

      <div className="flex items-center justify-between px-5 py-3">
        <p className="text-[12.5px] font-semibold text-ink-500">
          {filter.result.length}곳
          {filter.regionId !== 'all' &&
            ` · ${regions.find((r) => r.id === filter.regionId)?.name ?? ''}`}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMapMode((v) => !v)}
            className={cn(
              'pressable mr-1 flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-bold',
              mapMode ? 'bg-brand-500 text-paper' : 'bg-white text-ink-700 ring-1 ring-inset ring-ink-200',
            )}
          >
            <Icon name="pin" size={13} strokeWidth={2.2} />
            지도
          </button>
          {SORTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => filter.setSort(s.id)}
              className={cn(
                'rounded-lg px-2 py-1 text-[12px] font-bold',
                filter.sort === s.id ? 'text-ink-900' : 'text-ink-300',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {mapMode && filter.result.length > 0 && (
        <div className="relative mb-2">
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
        <>
          <ul className="divide-y divide-ink-100 px-1">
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
            <div ref={sentinelRef} className="border-t border-ink-100">
              <PlaceRowSkeleton rows={3} />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="찾는 장소가 없어요"
          description="SNS 링크를 등록하면 새로운 장소를 추가할 수 있어요."
          action={
            <Button onClick={() => navigate(ROUTES.home)}>SNS 링크 등록하기</Button>
          }
        />
      )}

      <div className="px-5 pb-6 pt-4">
        <p className="text-[11.5px] leading-relaxed text-ink-300">
          한국관광공사 국문관광정보 서비스 OpenAPI에 등록된 강원도 장소예요. 매일 자정에 새로 받아옵니다.
        </p>
      </div>

      <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
