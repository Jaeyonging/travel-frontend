import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '@/components/icon'
import TripMap from '@/components/map'
import { Button, Chip, EmptyState, StatRow } from '@/components/ui'
import { ActionBar, TopBar } from '@/components/layout'
import { useToast } from '@/components/feedback'
import { PlaceDetailSheet, PlaceRow } from '@/features/places'
import { CATEGORY_META } from '@/lib/constants'
import { formatMinutes } from '@/lib/format'
import { useCandidates, useCatalog } from '@/store'
import { ROUTES } from '@/app/routes'
import type { Place, PlaceCategory } from '@/types'

type SavedFilter = PlaceCategory | 'all' | 'sns'

const FILTERS: { id: SavedFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'sns', label: 'SNS에서 담은 곳' },
  { id: 'attraction', label: CATEGORY_META.attraction.label },
  { id: 'food', label: CATEGORY_META.food.label },
  { id: 'cafe', label: CATEGORY_META.cafe.label },
  { id: 'stay', label: CATEGORY_META.stay.label },
]

export default function SavedPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { candidates, toggleCandidate } = useCandidates()
  const { regions, places } = useCatalog()

  const [filter, setFilter] = useState<SavedFilter>('all')
  const [detail, setDetail] = useState<Place | null>(null)
  const [showMap, setShowMap] = useState(true)

  const filtered = candidates.filter((p) =>
    filter === 'all' ? true : filter === 'sns' ? p.source === 'sns' : p.category === filter,
  )
  // 많이 담았고 도시가 섞여 있으면 도시별로 묶어서 보여준다 (지도 번호도 같은 순서)
  const cityOrder = Array.from(new Set(filtered.map((p) => p.city)))
  const grouped = filtered.length >= 8 && cityOrder.length >= 2
  const list = grouped ? cityOrder.flatMap((c) => filtered.filter((p) => p.city === c)) : filtered

  // 지도 마커는 아래 목록과 같은 순서·번호로, 색은 권역별
  const regionColor = (regionId: string) =>
    regions.find((r) => r.id === regionId)?.color ?? '#1f5f4a'
  const mapList = list.length ? list : candidates // 필터에 맞는 곳이 없어도 지도는 그대로 (전체 담은 곳 표시)
  const markers = mapList.map((place, i) => ({
    place,
    index: i + 1,
    color: regionColor(place.regionId),
    active: detail?.id === place.id,
  }))
  const legend = regions.filter((r) => mapList.some((p) => p.regionId === r.id))

  const stats = useMemo(() => {
    const stayMinutes = candidates.reduce((sum, p) => sum + p.stayMinutes, 0)
    return {
      stayMinutes,
      snsCount: candidates.filter((p) => p.source === 'sns').length,
      needsCheck: candidates.filter((p) => p.verification === 'needs_check').length,
    }
  }, [candidates])

  // 빈 상태에서 바로 담아볼 수 있는 실사진 장소 (관광지 우선)
  const starters = useMemo(
    () =>
      places
        .filter((p) => p.image.startsWith('http') && p.category === 'attraction')
        .slice(0, 4),
    [places],
  )

  if (candidates.length === 0) {
    return (
      <div>
        <TopBar title="담은 곳" />
        <EmptyState
          compact={starters.length > 0}
          icon="bookmark"
          title="아직 담은 곳이 없어요"
          description={
            <>
              SNS에서 본 영상 링크를 붙여넣으면
              <br />
              장소를 자동으로 담아드려요.
            </>
          }
          action={
            <Button size="lg" onClick={() => navigate(ROUTES.home)}>
              링크 붙여넣으러 가기
            </Button>
          }
        />
        {starters.length > 0 && (
          <section className="border-t border-ink-100 pb-6 pt-5">
            <div className="flex items-end justify-between px-5">
              <div>
                <h2 className="text-[16px] font-bold tracking-tight">먼저 담아볼 만한 곳</h2>
                <p className="mt-1 text-[12.5px] text-ink-500">링크 없이도 바로 담을 수 있어요</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTES.explore)}
                className="pressable flex items-center gap-0.5 text-[13px] font-semibold text-brand-600"
              >
                탐색 <Icon name="chevron-right" size={14} strokeWidth={2.2} />
              </button>
            </div>
            <ul className="mt-2 divide-y divide-ink-100">
              {starters.map((place) => (
                <li key={place.id}>
                  <PlaceRow
                    place={place}
                    saved={false}
                    onToggle={() => {
                      toggleCandidate(place.id)
                      toast('담은 곳에 추가했어요', 'success')
                    }}
                    onOpen={() => setDetail(place)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
        <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
      </div>
    )
  }

  return (
    <div>
      <TopBar
        title="담은 곳"
        right={
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className="pressable flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12.5px] font-bold text-ink-700"
          >
            <Icon name="pin" size={15} />
            {showMap ? '지도 접기' : '지도 보기'}
          </button>
        }
      />

      {showMap && (
        <div className="relative">
          <TripMap
            markers={markers}
            height={300}
            showLabels
            onSelect={(id) => setDetail(mapList.find((p) => p.id === id) ?? null)}
          />
          {legend.length > 1 && (
            <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
              {legend.map((r) => (
                <span
                  key={r.id}
                  className="flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[10.5px] font-bold text-ink-700 backdrop-blur"
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />
                  {r.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="px-5 py-4">
        <StatRow
          stats={[
            { label: '담은 곳', value: `${candidates.length}곳` },
            { label: 'SNS 발견', value: `${stats.snsCount}곳` },
            { label: '예상 체류', value: formatMinutes(stats.stayMinutes) },
          ]}
        />
      </div>

      {stats.needsCheck > 0 && (
        <div className="mx-5 mb-3 flex items-start gap-2 rounded-xl bg-coral-50 px-3 py-2.5">
          <Icon name="alert" size={15} className="mt-0.5 shrink-0 text-coral-500" />
          <p className="text-[11.5px] leading-relaxed text-coral-600">
            공공데이터에서 확인되지 않은 장소가 {stats.needsCheck}곳 있어요. 일정에 넣기 전에 한
            번 확인해 주세요.
          </p>
        </div>
      )}

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-5 pb-3">
        {FILTERS.map((f) => (
          <Chip key={f.id} size="sm" active={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </Chip>
        ))}
      </div>

      <div className="min-h-[52vh]">
      {list.length === 0 && (
        <div className="mx-5 mb-2 rounded-2xl border border-dashed border-ink-200 px-4 py-8 text-center">
          <p className="text-[13.5px] font-bold text-ink-700">이 분류로 담은 곳이 아직 없어요</p>
          <p className="mt-1 text-[12px] text-ink-500">지도에는 담은 곳 전체를 표시하고 있어요</p>
          <button type="button" onClick={() => setFilter('all')} className="pressable mt-3 text-[12.5px] font-semibold text-brand-600">전체 보기</button>
        </div>
      )}
      <ul className="divide-y divide-ink-100 border-t border-ink-100">
        {list.map((place, i) => (
          <li key={place.id}>
            {grouped && (i === 0 || list[i - 1].city !== place.city) && (
              <div className="flex items-center gap-2 bg-paper px-5 pb-1.5 pt-3">
                <span className="font-display text-[14px] font-extrabold text-ink-900">{place.city}</span>
                <span className="text-[12px] font-semibold text-ink-500">{list.filter((p) => p.city === place.city).length}곳</span>
                <span aria-hidden className="h-px flex-1 bg-ink-200" />
              </div>
            )}
            <PlaceRow
              place={place}
              rank={i + 1}
              saved
              onToggle={() => {
                toggleCandidate(place.id)
                toast('담은 곳에서 뺐어요', 'remove')
              }}
              onOpen={() => setDetail(place)}
            />
          </li>
        ))}
      </ul>
      </div>

      <div className="px-5 py-5">
        <button
          type="button"
          onClick={() => navigate(ROUTES.explore)}
          className="pressable flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-ink-200 py-4 text-[13.5px] font-bold text-ink-500"
        >
          <Icon name="plus" size={16} strokeWidth={2.2} />
          장소 더 찾아보기
        </button>
      </div>

      <ActionBar>
        <Button
          size="lg"
          full
          onClick={() => navigate(ROUTES.planNew)}
          disabled={candidates.length < 2}
        >
          <Icon name="sparkle" size={18} strokeWidth={2.2} />
          {candidates.length}곳으로 일정 만들기
        </Button>
      </ActionBar>

      <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
