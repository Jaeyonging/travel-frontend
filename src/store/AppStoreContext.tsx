import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { BootSplash, ErrorState } from '@/components/feedback'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useAuth } from '@/features/auth'
import { useRef } from 'react'
import type {
  AppNotification,
  BootstrapData,
  Festival,
  Itinerary,
  Place,
  Region,
  SnsContent,
  TripCondition,
} from '@/types'
import { DEFAULT_CONDITION, bumpToToday } from './defaults'

export interface AppStoreValue {
  /** 공용 카탈로그 (서버 /api/bootstrap 응답 — 공공데이터) */
  places: Place[]
  regions: Region[]
  festivals: Festival[]
  /** 이 기기에서 분석한 SNS 콘텐츠 */
  snsContents: SnsContent[]
  /** 서버가 미리 분석해 둔 예시 영상 한 건 (홈 미리보기용, 없으면 null) */
  sample: SnsContent | null
  /** 이 기기에서 만든 일정 전부 */
  itineraries: Itinerary[]
  /** 홈과 MY에서 대표로 보여주는 여행 (가장 최근 저장한 일정, 없으면 null) */
  itinerary: Itinerary | null

  /** 사용자 상태 */
  candidateIds: string[]
  candidates: Place[]
  analyzedIds: string[]
  condition: TripCondition
  excludedPlaceIds: string[]
  notifications: AppNotification[]
  unreadCount: number
  /** 저장한 여행 id 목록 (최근 것이 앞) */
  savedTripIds: string[]
  /** 사용자가 직접 바꾼 Day별 장소 순서. 키는 `${일정id}-${day}` */
  dayOrders: Record<string, string[]>
  getItinerary: (id: string) => Itinerary | undefined

  getPlace: (id: string) => Place | undefined
  isCandidate: (id: string) => boolean
  toggleCandidate: (id: string) => void
  removeCandidate: (id: string) => void
  removeCandidates: (ids: string[]) => void
  addCandidates: (ids: string[]) => void
  /** 분석 결과로 새로 알게 된 장소(미등록 포함)를 카탈로그에 합침 */
  addPlaces: (places: Place[]) => void
  /** 앱 안에서 만든 알림(분석 완료 등) 추가 — 기기에 저장 (비로그인용) */
  addNotification: (n: AppNotification) => void
  /** 계정 알림을 서버에서 다시 불러옴 */
  refreshNotifications: (token: string | null) => Promise<void>
  markAnalyzed: (id: string) => void
  addSnsContent: (content: SnsContent) => void
  addItinerary: (itinerary: Itinerary) => void
  setCondition: (condition: TripCondition) => void
  toggleExcluded: (id: string) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  setDayOrder: (key: string, placeIds: string[]) => void
  resetDayOrder: (key: string) => void
  dayStarts: Record<string, string>
  /** 날짜 시작 시각 설정 (null이면 원래대로) */
  setDayStart: (key: string, time: string | null) => void
  addSavedTrip: (id: string) => void
  /** 저장 목록과 기기 보관분에서 일정 제거 (서버 기록도 비동기 삭제) */
  removeSavedTrip: (id: string) => void
}

export const AppStoreContext = createContext<AppStoreValue | null>(null)

/** 기기(브라우저)에 남기는 사용자 상태 — 로그인 연동 전까지 이 기기에서만 유지 */
const STORAGE_KEY = 'gp:user-state'
interface PersistedState {
  candidateIds: string[]
  analyzedIds: string[]
  snsContents: SnsContent[]
  itineraries: Itinerary[]
  savedTripIds: string[]
  dayOrders: Record<string, string[]>
  condition: TripCondition
  /** 일정에서 뺀 장소 (계정에도 저장) */
  excludedPlaceIds: string[]
  /** 날짜별 시작 시각 { 'tripId-day': 'HH:MM' } */
  dayStarts: Record<string, string>
}
const EMPTY: PersistedState = {
  candidateIds: [],
  analyzedIds: [],
  snsContents: [],
  itineraries: [],
  savedTripIds: [],
  dayOrders: {},
  condition: DEFAULT_CONDITION,
  excludedPlaceIds: [],
  dayStarts: {},
}
function toServerInput(s: PersistedState) {
  return {
    candidateIds: s.candidateIds,
    analyzedIds: s.analyzedIds,
    snsContentIds: s.snsContents.map((c) => c.id),
    savedTripIds: s.savedTripIds,
    dayOrders: s.dayOrders,
    condition: s.condition,
    excludedPlaceIds: s.excludedPlaceIds,
    dayStarts: s.dayStarts,
  }
}

function loadPersisted(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY
    const parsed = { ...EMPTY, ...(JSON.parse(raw) as Partial<PersistedState>) }
    return { ...parsed, condition: bumpToToday(parsed.condition) }
  } catch {
    return EMPTY
  }
}

/** 부트스트랩이 끝나야 앱을 그린다 — 로딩/실패 화면을 여기서 처리 */
export function AppStoreProvider({ children }: { children: ReactNode }) {
  const boot = useAsync<BootstrapData>(() => api.getBootstrap(), [])

  if (boot.isError) {
    return (
      <BootSplash>
        <div className="mt-6 w-full max-w-[360px]">
          <ErrorState error={boot.error} onRetry={boot.retry} />
        </div>
      </BootSplash>
    )
  }
  if (!boot.data) {
    return <BootSplash />
  }
  return <LoadedStoreProvider data={boot.data}>{children}</LoadedStoreProvider>
}

/** 기기 상태와 계정 상태를 합친다 — 둘 다 유지(합집합), 순서는 최근 것이 앞 */
function mergeStates(local: PersistedState, remote: PersistedState): PersistedState {
  const uniq = <T,>(arr: T[], key: (t: T) => string) => {
    const seen = new Set<string>()
    return arr.filter((x) => (seen.has(key(x)) ? false : (seen.add(key(x)), true)))
  }
  return {
    candidateIds: uniq([...local.candidateIds, ...remote.candidateIds], (x) => x),
    analyzedIds: uniq([...local.analyzedIds, ...remote.analyzedIds], (x) => x),
    snsContents: uniq([...local.snsContents, ...remote.snsContents], (c) => c.id),
    itineraries: uniq([...local.itineraries, ...remote.itineraries], (it) => it.id),
    savedTripIds: uniq([...local.savedTripIds, ...remote.savedTripIds], (x) => x),
    dayOrders: { ...remote.dayOrders, ...local.dayOrders },
    excludedPlaceIds: uniq([...local.excludedPlaceIds, ...remote.excludedPlaceIds], (x) => x),
    dayStarts: { ...remote.dayStarts, ...local.dayStarts },
    condition: local.condition,
  }
}

function LoadedStoreProvider({ data, children }: { data: BootstrapData; children: ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(() => loadPersisted())
  const excludedPlaceIds = persisted.excludedPlaceIds
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    let local: AppNotification[] = []
    try { local = JSON.parse(localStorage.getItem('gp:local-notifications') || '[]') as AppNotification[] } catch { /* 무시 */ }
    return [...local, ...data.notifications]
  })
  const refreshNotifications = useCallback(async (tk: string | null) => {
    if (!tk) return
    try {
      const server = await api.getNotifications(tk)
      setNotifications((prev) => [...server, ...prev.filter((n) => n.id.startsWith('local-'))])
    } catch { /* 오프라인 등 — 기존 목록 유지 */ }
  }, [])
  const persistLocalNotifications = (list: AppNotification[]) => {
    try { localStorage.setItem('gp:local-notifications', JSON.stringify(list.filter((n) => n.id.startsWith('local-')).slice(0, 50))) } catch { /* 무시 */ }
  }
  const addNotification = useCallback((n: AppNotification) => {
    setNotifications((prev) => { const next = [n, ...prev]; persistLocalNotifications(next); return next })
  }, [])
  const { token, user } = useAuth()

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
    } catch {
      /* 저장 공간 부족 등 — 화면 동작에는 영향 없음 */
    }
  }, [persisted])

  // --- 계정 동기화 ---
  // · 이 기기에서 그 계정으로 처음 로그인: 기기 상태와 계정 상태를 합쳐(합집합) 올린다
  // · 이미 동기화된 기기에서 다시 로드(새로고침 등): 서버 상태로 덮어쓴다 — 삭제가 되살아나지 않게
  // · 이후 변경은 0.8초 디바운스 업로드, 페이지를 닫거나 새로고침할 땐 남은 변경을 즉시 전송
  // · 로그아웃하면 남은 변경을 마저 올린 뒤 기기 데이터를 비운다
  const SYNCED_KEY = 'gp:synced-user'
  const DIRTY_KEY = 'gp:dirty' // 아직 서버에 올라가지 않은 변경이 있음 (새로고침 경합 대비)
  const syncedUserRef = useRef<number | null>(null)
  const hydratedRef = useRef(false)
  const dirtyRef = useRef(false)
  const latestRef = useRef(persisted)
  latestRef.current = persisted
  // 마지막으로 확인한 '서버로 보내는 내용'. 이것이 달라졌을 때만 변경으로 친다 —
  // 로그인으로 토큰만 바뀐 경우나, 공유 링크로 받은 일정을 화면이 캐싱한 경우(서버에 안 올라가는 필드)는
  // 변경이 아니다. 이걸 변경으로 세면 비어 있는 기기 상태가 '최신'이 돼 계정 데이터를 지운다
  const seenPayloadRef = useRef(JSON.stringify(toServerInput(persisted)))
  // 동기화가 스스로 넣은 상태 — 방금 받아온 것을 다시 올리지 않게
  const appliedRef = useRef<PersistedState | null>(null)
  // 로그아웃 직전 토큰 — 아직 못 올린 변경을 그 계정으로 마저 보낸다
  const prevTokenRef = useRef<string | null>(null)

  /** 디바운스를 기다리지 않고 지금 보낸다 (창 닫기·로그아웃) */
  const flushState = useCallback((tk: string, state: PersistedState) => {
    try {
      void fetch('/api/me/state', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` },
        body: JSON.stringify(toServerInput(state)),
      })
      dirtyRef.current = false
      window.localStorage.removeItem(DIRTY_KEY)
    } catch {
      /* 무시 */
    }
  }, [])

  useEffect(() => {
    const prevToken = prevTokenRef.current
    prevTokenRef.current = token
    if (!token || !user) {
      if (syncedUserRef.current !== null || window.localStorage.getItem(SYNCED_KEY)) {
        // 기기를 비우기 전에, 올리지 못한 변경을 방금까지 쓰던 계정으로 보낸다
        if (prevToken && dirtyRef.current) flushState(prevToken, latestRef.current)
        syncedUserRef.current = null
        hydratedRef.current = false
        dirtyRef.current = false
        window.localStorage.removeItem(SYNCED_KEY)
        window.localStorage.removeItem(DIRTY_KEY)
        // 직접 로그아웃했을 때만 기기 데이터를 비운다. 세션 만료로 풀린 경우엔 남겨 두고, 다시 로그인하면 계정과 합친다
        if (window.localStorage.getItem('gp:auth-expired') !== '1') {
          setPersisted(EMPTY)
          // 알림도 함께 비운다 — 안 그러면 이전 계정의 알림과 기기 알림이 다음 사용자 화면에 그대로 남는다
          setNotifications([])
          try { window.localStorage.removeItem('gp:local-notifications') } catch { /* 무시 */ }
        }
      }
      return
    }
    if (syncedUserRef.current === user.id) return
    syncedUserRef.current = user.id
    hydratedRef.current = false
    void refreshNotifications(token)
    const firstTimeOnDevice = window.localStorage.getItem(SYNCED_KEY) !== String(user.id)
    let cancelled = false
    api
      .getMyState(token)
      .then((remote) => {
        if (cancelled) return
        const remoteState: PersistedState | null = remote
          ? {
              candidateIds: remote.candidateIds,
              analyzedIds: remote.analyzedIds,
              snsContents: remote.snsContents,
              itineraries: remote.itineraries,
              savedTripIds: remote.savedTripIds,
              dayOrders: remote.dayOrders,
              condition: bumpToToday(remote.condition ?? latestRef.current.condition),
              excludedPlaceIds: remote.excludedPlaceIds ?? [],
              dayStarts: remote.dayStarts ?? {},
            }
          : null
        const pendingLocal = window.localStorage.getItem(DIRTY_KEY) === '1'
        setPersisted((local) => {
          // 서버에 못 올린 변경이 기기에 남아 있으면 기기 것이 최신 — 서버를 기기 상태로 맞춘다
          const next = !remoteState || pendingLocal ? local : firstTimeOnDevice ? mergeStates(local, remoteState) : remoteState
          appliedRef.current = next
          if (firstTimeOnDevice || !remoteState || pendingLocal) {
            void api.saveMyState(token, toServerInput(next)).then(() => window.localStorage.removeItem(DIRTY_KEY)).catch(() => {})
          }
          return next
        })
        window.localStorage.setItem(SYNCED_KEY, String(user.id))
        hydratedRef.current = true
        dirtyRef.current = false
      })
      .catch(() => {
        hydratedRef.current = true // 서버 실패 시에도 기기 상태로 계속 사용
      })
    return () => {
      cancelled = true
    }
  }, [token, user])

  useEffect(() => {
    const payload = JSON.stringify(toServerInput(persisted))
    const changed = seenPayloadRef.current !== payload
    const selfApplied = appliedRef.current === persisted // 동기화가 방금 넣어 준 상태
    seenPayloadRef.current = payload
    // 계정에 저장되는 내용이 실제로 달라졌을 때만 올린다
    if (!token || !changed || selfApplied) return
    if (!hydratedRef.current) {
      // 서버 상태를 받기 전에 사용자가 뭔가 바꿨다면, 받은 뒤 서버 것으로 덮어쓰지 않도록 표시
      window.localStorage.setItem(DIRTY_KEY, '1')
      return
    }
    dirtyRef.current = true
    window.localStorage.setItem(DIRTY_KEY, '1')
    const t = window.setTimeout(() => {
      void api
        .saveMyState(token, toServerInput(persisted))
        .then(() => {
          dirtyRef.current = false
          window.localStorage.removeItem(DIRTY_KEY)
        })
        .catch(() => {})
    }, 800)
    return () => window.clearTimeout(t)
  }, [persisted, token])

  // 닫기/새로고침 직전: 디바운스 대기 중인 변경을 keepalive로 바로 보낸다
  useEffect(() => {
    if (!token) return
    const flush = () => {
      if (dirtyRef.current) flushState(token, latestRef.current)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibility)
    // 둘 다 떼야 한다 — 안 떼면 로그아웃 뒤에도 옛 토큰을 쥔 리스너가 남아 비워진 상태를 그 계정에 올린다
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [token, flushState])

  const update = useCallback(
    (patch: (prev: PersistedState) => Partial<PersistedState>) =>
      setPersisted((prev) => ({ ...prev, ...patch(prev) })),
    [],
  )

  // 부트스트랩에 없던 장소(링크 분석으로 새로 등록된 미등록 장소 등)는 기기에 따로 보관해 합친다
  const [extraPlaces, setExtraPlaces] = useState<Place[]>(() => {
    try {
      const raw = localStorage.getItem('gp:extra-places')
      return raw ? (JSON.parse(raw) as Place[]) : []
    } catch {
      return []
    }
  })
  const allPlaces = useMemo(() => {
    const known = new Set(data.places.map((p) => p.id))
    const extra = extraPlaces.filter((p) => !known.has(p.id))
    return extra.length ? [...data.places, ...extra] : data.places
  }, [data.places, extraPlaces])
  const addPlaces = useCallback((incoming: Place[]) => {
    setExtraPlaces((prev) => {
      const byId = new Map(prev.map((p) => [p.id, p]))
      for (const p of incoming) byId.set(p.id, p)
      const next = Array.from(byId.values()).slice(-300)
      try { localStorage.setItem('gp:extra-places', JSON.stringify(next)) } catch { /* 저장 공간 부족 등 */ }
      return next
    })
  }, [])
  const placeMap = useMemo(() => new Map(allPlaces.map((p) => [p.id, p])), [allPlaces])
  const getPlace = useCallback((id: string) => placeMap.get(id), [placeMap])

  const toggleCandidate = useCallback(
    (id: string) =>
      update((s) => ({
        candidateIds: s.candidateIds.includes(id)
          ? s.candidateIds.filter((x) => x !== id)
          : [...s.candidateIds, id],
      })),
    [update],
  )
  const removeCandidate = useCallback(
    (id: string) => update((s) => ({ candidateIds: s.candidateIds.filter((x) => x !== id) })),
    [update],
  )
  const removeCandidates = useCallback(
    (ids: string[]) => update((s) => ({ candidateIds: s.candidateIds.filter((x) => !ids.includes(x)) })),
    [update],
  )
  const addCandidates = useCallback(
    (ids: string[]) =>
      update((s) => ({ candidateIds: Array.from(new Set([...s.candidateIds, ...ids])) })),
    [update],
  )
  const markAnalyzed = useCallback(
    (id: string) =>
      update((s) => ({ analyzedIds: s.analyzedIds.includes(id) ? s.analyzedIds : [...s.analyzedIds, id] })),
    [update],
  )
  const addSnsContent = useCallback(
    (content: SnsContent) =>
      update((s) => ({
        snsContents: [content, ...s.snsContents.filter((c) => c.id !== content.id)],
        analyzedIds: s.analyzedIds.includes(content.id) ? s.analyzedIds : [...s.analyzedIds, content.id],
      })),
    [update],
  )
  const addItinerary = useCallback(
    (itinerary: Itinerary) =>
      update((s) => ({
        itineraries: [itinerary, ...s.itineraries.filter((it) => it.id !== itinerary.id)],
      })),
    [update],
  )
  const setCondition = useCallback(
    (condition: TripCondition) => update(() => ({ condition })),
    [update],
  )
  const setDayOrder = useCallback(
    (key: string, placeIds: string[]) =>
      update((s) => ({ dayOrders: { ...s.dayOrders, [key]: placeIds } })),
    [update],
  )
  const resetDayOrder = useCallback(
    (key: string) =>
      update((s) => {
        const next = { ...s.dayOrders }
        delete next[key]
        return { dayOrders: next }
      }),
    [update],
  )
  const setDayStart = useCallback(
    (key: string, time: string | null) =>
      update((s) => {
        const next = { ...s.dayStarts }
        if (time) next[key] = time
        else delete next[key]
        return { dayStarts: next }
      }),
    [update],
  )
  const addSavedTrip = useCallback(
    (id: string) =>
      update((s) => ({
        savedTripIds: s.savedTripIds.includes(id) ? s.savedTripIds : [id, ...s.savedTripIds],
      })),
    [update],
  )

  const removeSavedTrip = useCallback(
    (id: string) => {
      update((s) => ({
        savedTripIds: s.savedTripIds.filter((x) => x !== id),
        itineraries: s.itineraries.filter((it) => it.id !== id),
      }))
      void api.deleteTrip(id, token).catch(() => {})
    },
    [update, token],
  )

  const toggleExcluded = useCallback((id: string) => {
    update((s) => ({ excludedPlaceIds: s.excludedPlaceIds.includes(id) ? s.excludedPlaceIds.filter((x) => x !== id) : [...s.excludedPlaceIds, id] }))
  }, [update])

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => { const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n)); persistLocalNotifications(next); return next })
    if (!id.startsWith('local-')) void api.markNotificationRead(id, token ?? undefined).catch(() => {}) // 실패해도 화면 상태는 유지
  }, [token])
  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => { const next = prev.map((n) => ({ ...n, read: true })); persistLocalNotifications(next); return next })
    void api.markAllNotificationsRead(token ?? undefined).catch(() => {})
  }, [token])

  const value = useMemo<AppStoreValue>(() => {
    const { candidateIds, analyzedIds, snsContents, itineraries, savedTripIds, dayOrders, condition } =
      persisted
    const getItinerary = (id: string) => itineraries.find((it) => it.id === id)
    const latestSavedId = savedTripIds.find((id) => getItinerary(id))
    return {
      places: allPlaces,
      regions: data.regions,
      festivals: data.festivals,
      sample: data.sample ?? null,
      snsContents,
      itineraries,
      itinerary: latestSavedId ? getItinerary(latestSavedId) ?? null : null,

      candidateIds,
      candidates: candidateIds.map((id) => placeMap.get(id)).filter((p): p is Place => Boolean(p)),
      analyzedIds,
      condition,
      excludedPlaceIds,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      savedTripIds,
      dayOrders,
      dayStarts: persisted.dayStarts,
      setDayStart,
      getItinerary,

      getPlace,
      isCandidate: (id) => candidateIds.includes(id),
      toggleCandidate,
      removeCandidate,
      removeCandidates,
      addCandidates,
      addPlaces,
      addNotification,
      refreshNotifications,
      markAnalyzed,
      addSnsContent,
      addItinerary,
      setCondition,
      toggleExcluded,
      markNotificationRead,
      markAllNotificationsRead,
      setDayOrder,
      resetDayOrder,
      addSavedTrip,
      removeSavedTrip,
    }
  }, [
    data,
    persisted,
    excludedPlaceIds,
    notifications,
    placeMap,
    allPlaces,
    getPlace,
    toggleCandidate,
    removeCandidate,
    removeCandidates,
    addCandidates,
    markAnalyzed,
    addSnsContent,
    addItinerary,
    setCondition,
    toggleExcluded,
    markNotificationRead,
    markAllNotificationsRead,
    setDayOrder,
    resetDayOrder,
    addSavedTrip,
    removeSavedTrip,
  ])

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}
