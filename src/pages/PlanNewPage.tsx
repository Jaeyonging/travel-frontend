import { useCallback, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Icon from '@/components/icon'
import { Button, CardSection, Chip } from '@/components/ui'
import { TopBar, ActionBar } from '@/components/layout'
import { ErrorState, LoadingScreen } from '@/components/feedback'
import {
  SelectedPlacesStrip,
  TripConditionForm,
  useItineraryGeneration,
} from '@/features/itinerary'
import { bumpToToday, useCandidates, useCatalog, useTrip } from '@/store'
import { ROUTES } from '@/app/routes'
import type { Itinerary, Place, TripCondition } from '@/types'

/** 시군만 골라 추천받을 때 한 번에 고를 수 있는 시군 수 */
const MAX_CITIES = 3

export default function PlanNewPage() {
  const navigate = useNavigate()
  const { state } = useLocation() as {
    state?: { placeIds?: string[]; condition?: Partial<TripCondition>; subsetLabel?: string }
  }

  const { candidates, removeCandidates } = useCandidates()
  const { places, regions, getPlace } = useCatalog()
  const { condition, setCondition, addSavedTrip, addItinerary } = useTrip()

  // 특정 장소만 넘겨받으면 그 장소로 시작합니다 (분석 결과·권역 나누기에서 온 경우)
  const [selectedIds, setSelectedIds] = useState<string[]>(
    () => state?.placeIds ?? candidates.map((p) => p.id),
  )
  // 담은 곳 전체가 아니라 일부로 만들 때, 무엇으로 좁혔는지 알려주는 말
  const [subsetLabel, setSubsetLabel] = useState<string | null>(
    state?.placeIds ? (state.subsetLabel ?? '이 영상에서 찾은') : null,
  )
  const [draft, setDraft] = useState<TripCondition>(() => bumpToToday({ ...condition, ...(state?.condition ?? {}) }))

  const selectedPlaces = useMemo(
    () => selectedIds.map((id) => getPlace(id)).filter((p): p is Place => Boolean(p)),
    [selectedIds, getPlace],
  )

  // 장소가 2곳 미만이면 '시군만 고르고 추천받기'로 만든다
  const seedMode = selectedPlaces.length < 2

  const handleSuccess = useCallback(
    (itinerary: Itinerary) => {
      setCondition(draft)
      addItinerary(itinerary)
      addSavedTrip(itinerary.id)
      // 일정으로 옮겨진 장소는 담은 곳에서 정리 — 다음 일정과 섞이지 않게 (일정 화면의 '다시 만들기'는 일정 안의 장소로 시작)
      const used = itinerary.days.flatMap((d) => d.items.map((i) => i.placeId))
      removeCandidates(used)
      navigate(ROUTES.plan(itinerary.id), { replace: true })
    },
    [draft, navigate, setCondition, addItinerary, addSavedTrip, removeCandidates],
  )

  const generation = useItineraryGeneration(handleSuccess)

  // 권역별 장소 수 — 섞여 있으면 한 권역만 골라 만들 수 있게 칩으로 보여줍니다
  const regionGroups = useMemo(() => {
    const byRegion = new Map<string, Place[]>()
    for (const p of selectedPlaces) byRegion.set(p.regionId, [...(byRegion.get(p.regionId) ?? []), p])
    return Array.from(byRegion.entries())
      .map(([id, list]) => ({ id, name: regions.find((r) => r.id === id)?.name ?? id, places: list }))
      .sort((a, b) => b.places.length - a.places.length)
  }, [selectedPlaces, regions])
  const crossRegion = regionGroups.length > 1

  // 시군 칩 — 등록된 장소가 많은 순 (강원 18개 시군)
  const cityOptions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of places) counts.set(p.city, (counts.get(p.city) ?? 0) + 1)
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map(([name]) => name)
  }, [places])

  const toggleCity = (city: string) => {
    const has = draft.cities.includes(city)
    if (!has && draft.cities.length >= MAX_CITIES) return
    setDraft({ ...draft, cities: has ? draft.cities.filter((c) => c !== city) : [...draft.cities, city] })
  }

  const useAllSaved = () => {
    setSelectedIds(candidates.map((p) => p.id))
    setSubsetLabel(null)
  }

  const pickRegion = (group: (typeof regionGroups)[number]) => {
    setSelectedIds(group.places.map((p) => p.id))
    setSubsetLabel(group.name)
  }

  const canStart = !seedMode || draft.cities.length > 0
  const start = () =>
    generation.generate({ placeIds: selectedPlaces.map((p) => p.id), condition: draft })

  if (generation.isGenerating) {
    return (
      <LoadingScreen
        title={
          <>
            실제로 다닐 수 있는
            <br />
            동선으로 만들고 있어요
          </>
        }
        steps={generation.steps}
        current={generation.step}
      />
    )
  }

  if (generation.isError) {
    return (
      <div className="flex min-h-dvh flex-col">
        <TopBar title="일정 만들기" back />
        <ErrorState
          full
          error={generation.error}
          onRetry={generation.retry}
          onSecondary={() => generation.reset()}
          secondaryLabel="조건 다시 고르기"
        />
      </div>
    )
  }

  const hiddenCount = candidates.length - selectedIds.length
  const usedRegionNames = regionGroups.map((g) => g.name).join(', ')

  return (
    <div className="pb-2">
      <TopBar title="일정 만들기" back />

      {subsetLabel && !seedMode && (
        <div className="mx-5 mt-4 flex items-center gap-2.5 rounded-2xl bg-brand-50 px-4 py-3">
          <Icon name="pin" size={15} className="shrink-0 text-brand-500" />
          <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-brand-700">
            {subsetLabel} {selectedIds.length}곳으로만 만들어요
          </p>
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={useAllSaved}
              className="pressable shrink-0 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11.5px] font-extrabold text-brand-600"
            >
              담은 {candidates.length}곳 전체로
            </button>
          )}
        </div>
      )}

      {selectedPlaces.length > 0 && (
        <SelectedPlacesStrip
          places={selectedPlaces}
          onRemove={(id) => setSelectedIds((prev) => prev.filter((x) => x !== id))}
          onEdit={() => navigate(ROUTES.saved)}
        />
      )}

      {seedMode && (
        <section className="px-5 pt-4">
          <CardSection
            icon="pin"
            title="어디로 가세요?"
            desc={
              selectedPlaces.length === 1
                ? '담은 1곳에 더해, 고른 시군의 명소·맛집·숙소로 일정을 채워드려요'
                : '담은 곳이 없어도 괜찮아요. 고른 시군의 명소·맛집·숙소로 일정을 채워드려요'
            }
            right={<span className="text-[12px] font-bold text-ink-300">{draft.cities.length}/{MAX_CITIES}</span>}
          >
            <div className="flex flex-wrap gap-1.5">
              {cityOptions.map((city) => (
                <Chip
                  key={city}
                  size="sm"
                  active={draft.cities.includes(city)}
                  onClick={() => toggleCity(city)}
                >
                  {city}
                </Chip>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate(ROUTES.home)}
              className="pressable mt-3 flex items-center gap-0.5 text-[12.5px] font-bold text-brand-600"
            >
              가고 싶은 곳이 나온 영상이 있다면 링크로 시작하기
              <Icon name="chevron-right" size={13} strokeWidth={2.2} />
            </button>
          </CardSection>
        </section>
      )}

      {crossRegion && (
        <div className="mx-5 mt-3 rounded-xl bg-amber-50 px-3 py-2.5 ring-1 ring-inset ring-amber-100">
          <p className="flex items-start gap-2 text-[12px] leading-relaxed text-amber-700">
            <Icon name="alert" size={15} className="mt-0.5 shrink-0 text-amber-600" />
            권역이 섞여 있어 이동이 길어질 수 있어요. 한 권역만 골라 먼저 만들어 보세요.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
            {regionGroups.map((group) => (
              <button
                key={group.id}
                type="button"
                disabled={group.places.length < 2}
                onClick={() => pickRegion(group)}
                className="pressable rounded-lg bg-white px-2.5 py-1.5 text-[12px] font-bold text-ink-700 ring-1 ring-inset ring-amber-200 disabled:opacity-50"
              >
                {group.name} {group.places.length}곳만
              </button>
            ))}
          </div>
        </div>
      )}

      <TripConditionForm value={draft} onChange={setDraft} />

      <div className="px-5 pb-4 pt-6">
        <p className="text-[11.5px] leading-relaxed text-ink-300">
          {seedMode
            ? '고른 시군에서 관광공사에 등록된 명소를 뼈대로 삼고, 실제 도로 이동 시간으로 동선을 짠 뒤 식사·숙소를 근처에서 채워 드려요.'
            : <>지역은 고른 장소를 기준으로 자동 판별해요{usedRegionNames && ` (${usedRegionNames})`}.
                실제 도로 이동 시간으로 동선을 짜고, 하루가 비면 고른 취향에 맞는 주변 장소로 채워 드려요.</>}
        </p>
      </div>

      <ActionBar>
        <Button size="lg" full onClick={start} disabled={!canStart}>
          <Icon name="sparkle" size={18} strokeWidth={2.2} />
          {seedMode
            ? draft.cities.length
              ? `${draft.cities.join('·')} 일정 추천받기`
              : '갈 시군을 골라 주세요'
            : `${selectedPlaces.length}곳으로 일정 만들기`}
        </Button>
      </ActionBar>
    </div>
  )
}
