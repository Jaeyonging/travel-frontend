import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Icon from '@/components/icon'
import { placeTitle } from '@/lib/placeName'
import MockMap, { type MapLink } from '@/components/map'
import { Button, Sheet, StatRow } from '@/components/ui'
import { ActionBar } from '@/components/layout'
import { useIsTabletWide } from '@/lib/tablet'
import { ErrorState, LoadingScreen, useToast } from '@/components/feedback'
import {
  AlternativePlaces,
  DayReorderList,
  DaySummary,
  DayTabs,
  DayWeather,
  IndoorSwapSheet,
  TripCostRow,
  weatherAt,
  ExcludedPlaces,
  ItineraryWarnings,
  MoveBadge,
  TimelineItem,
  TripFestivals,
  TripHero,
  applyOrder,
  findAlternatives,
  findTripFestivals,
  moveItem,
  recalculateSchedule,
  summarizeDay,
} from '@/features/itinerary'
import { FestivalDetailSheet } from '@/features/home'
import { PlaceDetailSheet } from '@/features/places'
import { DAY_COLORS } from '@/lib/constants'
import { formatKm, formatMinutes } from '@/lib/format'
import { useAsync } from '@/hooks/useAsync'
import { ApiError, api } from '@/lib/api'
import { preloadKakaoShare, shareItinerary } from '@/lib/kakaoShare'
import { useCandidates, useCatalog, useTrip } from '@/store'
import { ROUTES } from '@/app/routes'
import { usePushPrimer } from '@/features/push/PushPrimer'
import { useVisits, VisitSheet } from '@/features/visits'
import type { Festival, Itinerary, Place, TripCrowd, TripWeather } from '@/types'

function PlanResultView({ itinerary }: { itinerary: Itinerary }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { ensurePushPermission } = usePushPrimer()

  const { places, regions, festivals, getPlace, addPlaces } = useCatalog()
  const { candidateIds } = useCandidates()
  const {
    excludedPlaceIds,
    toggleExcluded,
    dayOrders,
    setDayOrder,
    resetDayOrder,
    dayStarts,
    setDayStart,
    savedTripIds,
    addSavedTrip,
    addItinerary,
  } = useTrip()
  const { addCandidates } = useCandidates()
  // 내 일정 목록에 없는 일정 = 공유 링크로 받은 일정 (보기 + 담기/저장만)
  const isMine = savedTripIds.includes(itinerary.id)

  const [dayIndex, setDayIndex] = useState(0)
  const [detail, setDetail] = useState<Place | null>(null)
  const [festivalDetail, setFestivalDetail] = useState<Festival | null>(null)
  const [splitOpen, setSplitOpen] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  // 두 칸 화면(가로 태블릿)의 지도 높이 = 보이는 화면 높이
  const split = useIsTabletWide()
  const [paneHeight, setPaneHeight] = useState(() => window.innerHeight)
  useEffect(() => {
    if (!split) return
    const sync = () => setPaneHeight(window.innerHeight)
    sync()
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [split])
  useEffect(() => preloadKakaoShare(), []) // 공유 버튼 누르기 전에 SDK 준비
  // 바텀시트가 화면 밖에서 올라오는 동안 지도를 만들면 마커 위치가 어긋난다 → 애니메이션이 끝난 뒤 마운트
  const [sheetMapReady, setSheetMapReady] = useState(false)
  useEffect(() => {
    if (!mapOpen) {
      setSheetMapReady(false)
      return
    }
    const t = window.setTimeout(() => setSheetMapReady(true), 380)
    return () => window.clearTimeout(t)
  }, [mapOpen])
  const [reordering, setReordering] = useState(false)

  // 다녀온 곳 기록 (로그인했을 때만, 오늘·지난 날짜에)
  const visits = useVisits()
  const [visitFor, setVisitFor] = useState<Place | null>(null)
  const [visitBusy, setVisitBusy] = useState(false)

  // 날씨 — 장소 좌표 기준 예보. 못 받아도 일정은 그대로 보인다
  const [weather, setWeather] = useState<TripWeather | null>(null)
  const [crowd, setCrowd] = useState<TripCrowd | null>(null)
  useEffect(() => {
    let alive = true
    api.getTripWeather(itinerary.id).then((w) => alive && setWeather(w)).catch(() => {})
    api.getTripCrowd(itinerary.id).then((c) => alive && setCrowd(c)).catch(() => {})
    return () => {
      alive = false
    }
    // 장소를 바꾸면(replace) 일정 객체가 새로 와서 다시 받는다
  }, [itinerary])

  const isMultiDay = itinerary.days.length > 1
  const day = itinerary.days[Math.min(dayIndex, itinerary.days.length - 1)]
  const dayColor = DAY_COLORS[dayIndex % DAY_COLORS.length]
  const dayWeather = weather?.days.find((d) => d.day === day.day)
  const busyIds = useMemo(
    () => new Set((crowd?.days.find((d) => d.day === day.day)?.places ?? []).filter((c) => c.level === 'busy').map((c) => c.placeId)),
    [crowd, day.day],
  )
  const weatherKinds = useMemo(
    () => Object.fromEntries((weather?.days ?? []).filter((d) => d.summary).map((d) => [d.date, d.summary!.kind])),
    [weather],
  )
  const today = new Date()
  const todayYmd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  const dayIdx = itinerary.days.findIndex((d) => d.day === day.day)
  const prevDay = itinerary.days[dayIdx - 1]
  // 뚜벅이 도착지(역·터미널) — 첫날은 여기서 출발한다
  const arrival = itinerary.summary.arrival
  const arrivalPlace = useMemo(
    () => (arrival ? ({ id: `hub-${arrival.id}`, name: arrival.name, lat: arrival.lat, lng: arrival.lng } as Place) : undefined),
    [arrival],
  )
  const prevDayLast = prevDay ? getPlace(prevDay.items[prevDay.items.length - 1]?.placeId) : dayIdx === 0 ? arrivalPlace : undefined
  const isLastDay = dayIdx === itinerary.days.length - 1

  const orderKey = `${itinerary.id}-${day.day}`
  const customOrder = dayOrders[orderKey]
  const dayStart = dayStarts[orderKey]

  // 제외한 장소를 빼고, 사용자가 바꾼 순서를 적용한 뒤, 시각과 이동 시간을 다시 계산합니다
  const items = useMemo(() => {
    const visible = day.items.filter((item) => !excludedPlaceIds.includes(item.placeId))
    const ordered = applyOrder(visible, customOrder)
    if (!customOrder && !dayStart) return ordered
    // 시작 시각을 바꿨으면 첫 장소 시각을 바꾼 뒤 나머지를 다시 흐르게
    const withStart = dayStart && ordered.length ? [{ ...ordered[0], startTime: dayStart }, ...ordered.slice(1)] : ordered
    return recalculateSchedule(withStart, getPlace, prevDayLast)
  }, [day, excludedPlaceIds, customOrder, dayStart, getPlace, prevDayLast])

  const stats = useMemo(() => summarizeDay(items, getPlace), [items, getPlace])

  const markers = items.map((item, i) => ({
    place: getPlace(item.placeId)!,
    index: i + 1,
    color: dayColor,
  }))
  // 카카오 길찾기가 준 실도로 경로 — 사용자가 순서를 바꾼 구간은 경로가 없어 직선으로 표시
  const paths = items.map((item) => item.moveFromPrev?.path ?? null)

  // 다른 Day의 장소는 회색 'D1'·'D2' 마커로 같이 보여주고, 전날 마지막 ↔ 오늘 첫 장소를 점선으로 이어
  // Day를 넘겨도 하나의 여행으로 읽히게 한다
  const contextMarkers = itinerary.days
    .filter((d) => d.day !== day.day)
    .flatMap((d) =>
      d.items
        .map((item) => getPlace(item.placeId))
        .filter((p): p is Place => Boolean(p))
        .map((place) => ({ place, muted: true, label: `D${d.day}` })),
    )
  // 다른 Day의 동선은 회색으로 깔고, 전날 마지막 → 오늘 첫 장소는 오늘 색 점선(실도로 경로 있으면 그대로)
  const links: MapLink[] = []
  for (const d of itinerary.days) {
    if (d.day === day.day) continue
    d.items.forEach((item, i) => {
      if (i === 0) return
      const from = getPlace(d.items[i - 1].placeId)
      const to = getPlace(item.placeId)
      if (from && to) links.push({ from, to, path: item.moveFromPrev?.path, style: 'ghost' })
    })
  }
  if (prevDayLast && items[0]) {
    const first = getPlace(items[0].placeId)
    if (first) links.push({ from: prevDayLast, to: first, path: items[0].moveFromPrev?.path, style: 'connector', color: dayColor })
  }
  const allMarkers = [...contextMarkers, ...markers]

  const tripPlaces = useMemo(
    () =>
      itinerary.days
        .flatMap((d) => d.items.map((i) => getPlace(i.placeId)))
        .filter((p): p is Place => Boolean(p)),
    [itinerary, getPlace],
  )

  // 여행 날짜와 겹치는 근처 축제
  const tripFestivals = useMemo(
    () => findTripFestivals(festivals, tripPlaces, itinerary.startDate, itinerary.endDate),
    [festivals, tripPlaces, itinerary.startDate, itinerary.endDate],
  )

  // 권역별 장소 — '권역이 섞여 있어요' 경고에서 한 권역씩 나눠 다시 만들 때 쓴다.
  // 플래너가 빈 시간에 넣은 '주변 추천'은 빼고 사용자가 고른 곳만 (새로 만들면 다시 채워진다)
  const regionGroups = useMemo(() => {
    const chosen = itinerary.days
      .flatMap((d) => d.items.filter((i) => !i.recommended).map((i) => getPlace(i.placeId)))
      .filter((p): p is Place => Boolean(p))
    const byRegion = new Map<string, Place[]>()
    for (const p of chosen) {
      const list = byRegion.get(p.regionId) ?? []
      if (!list.some((x) => x.id === p.id)) byRegion.set(p.regionId, [...list, p])
    }
    return Array.from(byRegion.entries())
      .map(([id, list]) => {
        const region = regions.find((r) => r.id === id)
        return { id, name: region?.name ?? id, cities: Array.from(new Set(list.map((p) => p.city))), places: list }
      })
      .sort((a, b) => b.places.length - a.places.length)
  }, [itinerary, getPlace, regions])

  // 이 날에서 마지막으로 뺀 장소 — 그 자리를 대신할 곳을 찾는다
  const removedHere = useMemo(() => {
    const dayIds = new Set(day.items.map((i) => i.placeId))
    const id = [...excludedPlaceIds].reverse().find((x) => dayIds.has(x))
    return id ? getPlace(id) : undefined
  }, [excludedPlaceIds, day, getPlace])

  const [alternatives, setAlternatives] = useState<Place[]>([])
  const [altLoading, setAltLoading] = useState(false)
  const [replacingId, setReplacingId] = useState<string | null>(null)
  useEffect(() => {
    if (!removedHere || !isMine) {
      setAlternatives([])
      return
    }
    let alive = true
    setAltLoading(true)
    const exclude = itinerary.days.flatMap((d) => d.items.map((i) => i.placeId))
    api
      .getNearbyPlaces(removedHere.id, exclude)
      .then((r) => {
        if (!alive) return
        addPlaces(r.places) // 카탈로그에 없던 장소도 바로 그릴 수 있게
        setAlternatives(r.places)
      })
      .catch(() => {
        // 서버가 안 되면 기기에 있는 장소로 가까운 곳이라도
        if (alive) setAlternatives(findAlternatives(removedHere, places, day))
      })
      .finally(() => {
        if (alive) setAltLoading(false)
      })
    return () => {
      alive = false
    }
    // 뺀 장소·보는 날이 바뀔 때만 다시 찾는다 (places 전체가 바뀔 때마다 부르지 않게)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [removedHere?.id, day.day, isMine, itinerary.id])

  // 비·눈 오는 날 야외 장소를 근처 실내 장소로 바꾸기
  const [indoorFor, setIndoorFor] = useState<Place | null>(null)
  const [indoorPlaces, setIndoorPlaces] = useState<Place[]>([])
  const [indoorLoading, setIndoorLoading] = useState(false)
  const openIndoorSwap = (place: Place) => {
    setIndoorFor(place)
    setIndoorPlaces([])
    setIndoorLoading(true)
    const exclude = itinerary.days.flatMap((d) => d.items.map((i) => i.placeId))
    api
      .getNearbyPlaces(place.id, exclude, { indoor: true, limit: 6 })
      .then((r) => {
        addPlaces(r.places)
        setIndoorPlaces(r.places)
      })
      .catch(() => setIndoorPlaces([]))
      .finally(() => setIndoorLoading(false))
  }
  const swapToIndoor = async (place: Place) => {
    if (!indoorFor || replacingId) return
    setReplacingId(place.id)
    try {
      const updated = await api.replaceTripPlace(itinerary.id, { day: day.day, fromPlaceId: indoorFor.id, toPlaceId: place.id })
      addItinerary(updated)
      if (customOrder) setDayOrder(orderKey, customOrder.map((id) => (id === indoorFor.id ? place.id : id)))
      toast(`${placeTitle(place.name)}(으)로 바꾸고 시간을 다시 계산했어요`, 'success')
      setIndoorFor(null)
    } catch (e) {
      toast(e instanceof ApiError && e.serverMessage ? e.serverMessage : '장소를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.', 'warn')
    } finally {
      setReplacingId(null)
    }
  }

  const replaceWith = async (place: Place) => {
    if (!removedHere || replacingId) return
    setReplacingId(place.id)
    try {
      const updated = await api.replaceTripPlace(itinerary.id, {
        day: day.day,
        fromPlaceId: removedHere.id,
        toPlaceId: place.id,
      })
      addItinerary(updated)
      toggleExcluded(removedHere.id) // 뺀 목록에서 정리
      if (customOrder) setDayOrder(orderKey, customOrder.map((id) => (id === removedHere.id ? place.id : id)))
      toast(`빠진 자리에 ${placeTitle(place.name)}을 넣고 시간을 다시 계산했어요`, 'success')
    } catch (e) {
      toast(e instanceof ApiError && e.serverMessage ? e.serverMessage : '장소를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.', 'warn')
    } finally {
      setReplacingId(null)
    }
  }

  const excludedPlaces = excludedPlaceIds
    .map((id) => getPlace(id))
    .filter((p): p is Place => Boolean(p))

  // 하단 노란 버튼: 카카오톡 공유
  const share = async () => {
    // 안드로이드 앱은 v1.2(versionCode 3)부터 intent:// 링크를 처리해 카카오톡을 연다 (ExternalLinks.kt)
    try {
      const how = await shareItinerary(itinerary, getPlace)
      if (how === 'kakao') toast('카카오톡을 열고 있어요', 'default')
      if (how === 'copied') toast('공유 링크를 복사했어요', 'success')
    } catch {
      toast('공유에 실패했어요. 잠시 후 다시 시도해 주세요.', 'warn')
    }
  }
  // 상단 공유 아이콘: 링크 복사 (받는 사람은 앱 설치·로그인 없이 바로 열림)
  const copyLink = async () => {
    const url = `${window.location.origin}/plan/${encodeURIComponent(itinerary.id)}`
    try {
      await navigator.clipboard.writeText(url)
      toast('일정 링크를 복사했어요', 'success')
    } catch {
      if (navigator.share) {
        try { await navigator.share({ title: itinerary.title, url }) } catch { /* 취소 */ }
      } else {
        toast('복사에 실패했어요. 주소창의 링크를 직접 복사해 주세요.', 'warn')
      }
    }
  }

  const handleReorder = (from: number, to: number) => {
    const ids = moveItem(items.map((item) => item.placeId), from, to)
    setDayOrder(orderKey, ids)
  }

  return (
    // 가로로 든 태블릿: 왼쪽에 일정(지금 화면 그대로), 오른쪽에 화면 높이를 꽉 채운 지도가 붙어 있다
    <div className={split ? 'flex items-start' : undefined}>
    <div className={split ? 'w-[480px] shrink-0' : undefined}>
      <TripHero itinerary={itinerary} onShare={copyLink} />

      {!isMine && (
        <p className="mx-5 mt-4 flex items-center gap-2 text-[13px] font-bold text-ink-700">
          <Icon name="share" size={15} strokeWidth={2} />
          공유받은 일정이에요
        </p>
      )}

      {isMultiDay && (
        <div className="px-5 pb-4 pt-5">
          <p className="eyebrow mb-2.5">여행 전체</p>
          <StatRow
            stats={[
              { label: '들르는 곳', value: `${itinerary.summary.totalPlaces}곳` },
              { label: '이동 거리', value: formatKm(itinerary.summary.totalDistanceKm) },
              { label: '이동 시간', value: formatMinutes(itinerary.summary.totalMoveMinutes) },
            ]}
          />
        </div>
      )}

      <ItineraryWarnings
        warnings={itinerary.warnings}
        actionFor={(w) => {
          const tripPlaceIds = itinerary.days.flatMap((d) => d.items.map((i) => i.placeId))
          if (w.title.includes('시간이 부족')) {
            // 뺀 장소는 담은 곳에 남아 있으므로 일정 장소 + 담은 곳 전부로, 종료일 하루 늘려 재생성
            const end = new Date(itinerary.endDate)
            end.setDate(end.getDate() + 1)
            return {
              label: '하루 늘려 다시 만들기',
              run: () =>
                navigate(ROUTES.planNew, {
                  state: {
                    placeIds: Array.from(new Set([...tripPlaceIds, ...candidateIds])),
                    condition: { startDate: itinerary.startDate, endDate: end.toISOString().slice(0, 10) },
                    subsetLabel: '이 일정과 담은 곳',
                  },
                }),
            }
          }
          if (w.title.includes('빡빡')) {
            return {
              label: '여유 있게 다시 만들기',
              run: () =>
                navigate(ROUTES.planNew, {
                  state: { placeIds: tripPlaceIds, condition: { pace: 'relaxed' }, subsetLabel: '이 일정의' },
                }),
            }
          }
          if (w.title.includes('권역') && regionGroups.some((g) => g.places.length >= 2)) {
            return { label: '권역별로 나눠 만들기', run: () => setSplitOpen(true) }
          }
          return null
        }}
      />

      <TripCostRow itinerary={itinerary} getPlace={getPlace} />

      <TripFestivals festivals={tripFestivals} onOpen={setFestivalDetail} />

      {isMultiDay && (
        <div className="pt-4">
          <DayTabs days={itinerary.days} activeIndex={dayIndex} onChange={setDayIndex} weather={weatherKinds} />
        </div>
      )}

      {!split && (
      <div className="relative w-full">
        <MockMap markers={allMarkers} paths={paths} links={links} route height={200} showLabels={false} />
        <button
          type="button"
          onClick={() => setMapOpen(true)}
          className="pressable absolute bottom-3 right-3 z-10 rounded-full bg-white px-3.5 py-2 text-[11.5px] font-bold text-ink-900 shadow-card"
        >
          전체 동선 크게 보기
        </button>
      </div>
      )}

      <DaySummary
        day={day}
        stats={stats}
        multiDay={isMultiDay}
        reordering={reordering}
        onToggleReorder={isMine ? () => setReordering((v) => !v) : undefined}
        startTime={items[0]?.startTime}
        startChanged={Boolean(dayStart)}
        onChangeStart={isMine ? (t) => { setDayStart(orderKey, t); if (t) toast(`${t}부터 시작하도록 시간을 다시 계산했어요`) } : undefined}
      />

      {weather && <DayWeather weather={dayWeather} upcoming={day.date >= todayYmd} />}

      {customOrder && (
        <div className="mx-5 mt-3 flex items-center gap-2 rounded-2xl bg-amber-50 px-3.5 py-2.5">
          <Icon name="alert" size={14} className="shrink-0 text-amber-600" />
          <p className="min-w-0 flex-1 text-[11.5px] leading-relaxed text-amber-700">
            바꾼 순서로 다시 계산했어요
          </p>
          <button
            type="button"
            onClick={() => {
              resetDayOrder(orderKey)
              toast('처음 만든 순서로 되돌렸어요')
            }}
            className="pressable shrink-0 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11.5px] font-extrabold text-ink-700"
          >
            되돌리기
          </button>
        </div>
      )}

      {reordering ? (
        <div className="pt-3">
          <p className="px-5 pb-2 text-[11.5px] text-ink-500">
            손잡이를 끌어 순서를 바꾸세요
          </p>
          <DayReorderList
            places={items.map((item) => getPlace(item.placeId)!)}
            onReorder={handleReorder}
          />
        </div>
      ) : (
      <ol className="surface relative mx-5 mt-4 px-3.5 py-1.5 before:absolute before:bottom-8 before:left-[25px] before:top-8 before:border-l-2 before:border-dotted before:border-ink-200">
        {items.map((item, i) => {
          const place = getPlace(item.placeId)!
          return (
            <li key={item.placeId}>
              {item.moveFromPrev && (
                <MoveBadge
                  move={item.moveFromPrev}
                  from={i > 0 ? getPlace(items[i - 1].placeId) : prevDayLast}
                  to={place}
                  fromLabel={i === 0 && dayIdx === 0 && arrival ? arrival.name : undefined}
                />
              )}
              <TimelineItem
                item={item}
                place={place}
                index={i + 1}
                color={dayColor}
                showPet={itinerary.companion === 'pet'}
                weather={weatherAt(dayWeather?.places.find((w) => w.placeId === place.id), item.startTime)}
                onSwapIndoor={isMine ? () => openIndoorSwap(place) : undefined}
                busy={busyIds.has(place.id)}
                onVisit={visits.enabled && isMine && day.date <= todayYmd ? () => setVisitFor(place) : undefined}
                visited={visits.get(place.id) ? (visits.get(place.id)!.rating ?? 0) : undefined}
                onOpen={() => setDetail(place)}
                onExclude={isMine ? () => {
                  toggleExcluded(place.id)
                  toast('일정에서 뺐어요. 아래에서 근처 장소로 바꿀 수 있어요', 'remove')
                } : undefined}
              />
            </li>
          )
        })}
      </ol>
      )}

      {/* 뚜벅이: 마지막 날 끝에 도착지로 돌아가는 이동 */}
      {arrival?.returnMinutes !== undefined && isLastDay && !reordering && (
        <p className="mx-5 mt-3 flex flex-wrap items-center gap-x-1.5 text-[12px] font-semibold tabular-nums text-ink-500">
          <Icon name="route" size={13} className="shrink-0" />
          <span className="font-extrabold text-ink-900">{arrival.name}</span>까지 {arrival.returnKm}km · 약 {formatMinutes(arrival.returnMinutes)}
          {arrival.returnTaxiFare !== undefined && <span className="text-ink-300">· 택시 약 {arrival.returnTaxiFare.toLocaleString('ko-KR')}원</span>}
        </p>
      )}

      <ExcludedPlaces places={excludedPlaces} onRestore={toggleExcluded} />
      {removedHere && (
        <AlternativePlaces
          removed={removedHere}
          places={alternatives}
          loading={altLoading}
          replacingId={replacingId}
          onAdd={replaceWith}
        />
      )}

      <VisitSheet
        place={visitFor}
        current={visitFor ? visits.get(visitFor.id) : undefined}
        busy={visitBusy}
        defaultDate={day.date}
        onClose={() => setVisitFor(null)}
        onSave={async (rating, note, visitedOn) => {
          if (!visitFor) return
          setVisitBusy(true)
          try {
            await visits.save({ placeId: visitFor.id, visitedOn, rating, note, tripId: itinerary.id })
            toast('다녀온 곳에 남겼어요', 'success')
            setVisitFor(null)
          } catch {
            toast('기록을 남기지 못했어요. 잠시 후 다시 시도해 주세요.', 'warn')
          } finally {
            setVisitBusy(false)
          }
        }}
        onRemove={async () => {
          if (!visitFor) return
          setVisitBusy(true)
          try {
            await visits.remove(visitFor.id)
            toast('기록을 지웠어요', 'remove')
            setVisitFor(null)
          } catch {
            toast('지우지 못했어요. 잠시 후 다시 시도해 주세요.', 'warn')
          } finally {
            setVisitBusy(false)
          }
        }}
      />

      <IndoorSwapSheet
        from={indoorFor}
        places={indoorPlaces}
        loading={indoorLoading}
        replacingId={replacingId}
        onPick={swapToIndoor}
        onOpenDetail={setDetail}
        onClose={() => setIndoorFor(null)}
      />

      <ActionBar>
        {isMine ? (
          <>
            <Button
              variant="outline"
              size="lg"
              className="shrink-0 whitespace-nowrap px-4"
              onClick={() =>
                navigate(ROUTES.planNew, {
                  state: { placeIds: itinerary.days.flatMap((d) => d.items.map((i) => i.placeId)), subsetLabel: '이 일정의' },
                })
              }
            >
              다시 만들기
            </Button>
            <Button variant="kakao" size="lg" full onClick={share}>
              카카오톡으로 공유
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="outline"
              size="lg"
              className="shrink-0 whitespace-nowrap px-4"
              onClick={() => {
                const ids = itinerary.days.flatMap((d) => d.items.map((i) => i.placeId))
                addCandidates(ids)
                toast(`장소 ${ids.length}곳을 담은 곳에 넣었어요`, 'success')
              }}
            >
              장소 담기
            </Button>
            <Button
              size="lg"
              full
              onClick={async () => {
                addItinerary(itinerary)
                await ensurePushPermission('trip')
                addSavedTrip(itinerary.id)
                toast('내 일정에 저장했어요', 'success')
              }}
            >
              내 일정에 저장
            </Button>
          </>
        )}
      </ActionBar>

      <Sheet open={mapOpen} onClose={() => setMapOpen(false)} title={`DAY ${day.day} 전체 동선`}>
        {sheetMapReady ? (
          <MockMap markers={allMarkers} paths={paths} links={links} route height={380} />
        ) : (
          <div className="h-[380px] w-full rounded-2xl bg-ink-100" />
        )}
        <ol className="mt-3 px-5">
          {markers.map((marker, i) => (
            <li key={marker.place.id} className="flex items-center gap-2.5 py-2">
              <span
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold text-white"
                style={{ background: marker.color }}
              >
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">
                {placeTitle(marker.place.name)}
              </span>
              <span className="text-[11.5px] text-ink-500">{items[i].startTime}</span>
            </li>
          ))}
        </ol>
      </Sheet>

      {/* 권역별로 나눠 만들기 — 한 권역을 골라 그 장소들로 새 일정을 만든다 */}
      <Sheet open={splitOpen} onClose={() => setSplitOpen(false)} title="어느 권역부터 만들까요?">
        <p className="px-5 text-[12.5px] leading-relaxed text-ink-500">
          지금 일정은 그대로 남아요
        </p>
        <div className="space-y-2 px-5 pb-3 pt-3">
          {regionGroups.map((group) => (
            <button
              key={group.id}
              type="button"
              disabled={group.places.length < 2}
              onClick={() => {
                setSplitOpen(false)
                navigate(ROUTES.planNew, {
                  state: {
                    placeIds: group.places.map((p) => p.id),
                    condition: {
                      startDate: itinerary.startDate,
                      endDate: itinerary.endDate,
                      transport: itinerary.transport,
                      companion: itinerary.companion,
                      themes: itinerary.themes,
                    },
                    subsetLabel: group.name,
                  },
                })
              }}
              className="pressable flex w-full items-center gap-3 rounded-2xl border border-ink-200 bg-white p-4 text-left disabled:opacity-50"
            >
              <Icon name="pin" size={18} strokeWidth={2} className="shrink-0 text-ink-900" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-extrabold">
                  {group.name} {group.places.length}곳으로 만들기
                </span>
                <span className="mt-0.5 block truncate text-[12px] text-ink-500">
                  {group.places.length < 2 ? '1곳뿐이라 따로 만들 수 없어요' : group.cities.join(' · ')}
                </span>
              </span>
              <Icon name="chevron-right" size={18} className="shrink-0 text-ink-300" />
            </button>
          ))}
        </div>
      </Sheet>

      <PlaceDetailSheet place={detail} onClose={() => setDetail(null)} />
      <FestivalDetailSheet festival={festivalDetail} overlapsTrip onClose={() => setFestivalDetail(null)} />
    </div>
    {split && (
      <aside className="sticky top-0 min-w-0 flex-1 p-3 pl-0" style={{ height: paneHeight }}>
        <div className="h-full overflow-hidden rounded-3xl shadow-card">
          <MockMap markers={allMarkers} paths={paths} links={links} route height={paneHeight - 24} onSelect={(id) => setDetail(getPlace(id) ?? null)} />
        </div>
      </aside>
    )}
    </div>
  )
}

/** 주소의 id로 일정을 찾는다. 기기에 저장돼 있으면 바로, 없으면(새로고침·공유 링크) 서버에서 가져온다 */
export default function PlanResultPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { getItinerary, addItinerary } = useTrip()
  const local = id ? getItinerary(id) : undefined
  const remote = useAsync<Itinerary>(() => api.getTrip(id ?? ''), [id], {
    immediate: !local && Boolean(id),
  })

  useEffect(() => {
    if (remote.data) addItinerary(remote.data)
  }, [remote.data, addItinerary])

  const itinerary = local ?? remote.data ?? null
  if (itinerary) return <PlanResultView itinerary={itinerary} />
  if (!id || remote.isError) {
    return (
      <ErrorState
        error={remote.error ?? new ApiError('notFound', '일정을 찾을 수 없어요')}
        full
        onSecondary={() => navigate(ROUTES.home)}
      />
    )
  }
  return <LoadingScreen title="일정을 불러오고 있어요" steps={['저장된 일정 찾는 중']} current={0} />
}
