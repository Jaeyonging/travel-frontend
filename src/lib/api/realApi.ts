import type {
  Itinerary,
  Place,
  PlaceDetail,
  AppNotification,
  AuthResponse,
  Insights,
  KakaoPlaceHit,
  ServerUserState,
  ServerUserStateInput,
  BootstrapData,
  GenerateItineraryInput,
  GenerateItineraryResult,
  SnsAnalysisResult,
  SnsLibraryPage,
  ChatReply,
  ChatTurn,
  TasteProfile,
  TripWeather,
  PlaceForecast,
  PlaceCrowd,
  SeasonCollections,
  Hub,
  MyVisits,
  PlaceVisit,
  TripCrowd,
} from '@/types'
import { request } from './http'
import type { AppleCredential } from '@/lib/native'
import { throwIfSimulated } from './simulate'

function post<T>(url: string, body: unknown): Promise<T> {
  return request<T>(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/**
 * 실제 백엔드 API. 시그니처는 목업(mockApi)과 동일 — 명세는 백엔드 api 문서 참고.
 * throwIfSimulated는 MY 탭 개발자 설정의 에러 화면 확인용 스위치입니다.
 */
export const api = {
  getBootstrap: (): Promise<BootstrapData> => {
    throwIfSimulated()
    return request('/api/bootstrap')
  },

  analyzeSnsUrl: (url: string): Promise<SnsAnalysisResult> => {
    throwIfSimulated()
    return post('/api/sns/analyze', { url })
  },

  /** 분석을 백그라운드 작업으로 시작. 이미 분석된 링크면 result가 바로 옴 (note가 있으면 항상 새로 분석).
   *  pushToken(앱 기기 토큰)을 붙이면 로그인하지 않았어도 끝났을 때 그 기기로 푸시가 간다 */
  startSnsAnalysis: (url: string, token?: string | null, note?: string, pushToken?: string | null): Promise<{ result?: SnsAnalysisResult; jobId?: string; stage?: string }> => {
    throwIfSimulated()
    return request('/api/sns/analyze/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(pushToken ? { 'X-Push-Token': pushToken } : {}) },
      body: JSON.stringify({ url, ...(note ? { note } : {}) }),
    })
  },

  /** 앱 푸시 기기 등록 — 토큰이 있으면 그 계정 기기로, 없으면 계정 없는 기기로 (로그아웃 반영). serverPush: 서버가 이 기기에 보낼 수 있는지 */
  registerPush: (device: { token: string; platform: 'android' | 'ios'; env?: string; appVersion?: string }, token?: string | null): Promise<{ ok: boolean; userId: number | null; serverPush: boolean }> =>
    request('/api/push/register', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(device) }),

  /** 내 기기들에 시험 푸시 (로그인 필요) */
  testPush: (token: string): Promise<{ sent: number; failed: number; gone: number; devices: number }> =>
    request('/api/push/test', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: '{}' }),

  /** 모두가 분석한 링크 */
  getSnsLibrary: (params: { q?: string; city?: string; sort?: 'recent' | 'places'; page?: number }, signal?: AbortSignal): Promise<SnsLibraryPage> => {
    const qs = new URLSearchParams()
    if (params.q) qs.set('q', params.q)
    if (params.city) qs.set('city', params.city)
    if (params.sort) qs.set('sort', params.sort)
    if (params.page) qs.set('page', String(params.page))
    return request(`/api/sns/library?${qs}`, { signal })
  },

  /** 강원 여행 수요 인사이트 — 익명 집계 (지자체·관광재단·로컬 사업자용) */
  getInsights: (): Promise<Insights> => request('/api/insights'),

  /** 목록에 없는 곳 직접 찾기 — 카카오맵 장소 검색(강원도 안) */
  searchKakaoPlaces: (q: string): Promise<{ places: KakaoPlaceHit[] }> =>
    request(`/api/places/search?q=${encodeURIComponent(q)}`),
  /** 탐색 검색어를 한국관광공사 키워드 검색(searchKeyword2)으로 실시간 조회 — 카탈로그에 있는 장소만, API 순서 */
  searchTourPlaces: (q: string): Promise<{ places: Place[]; total: number }> =>
    request(`/api/places/tour-search?q=${encodeURIComponent(q)}`),

  /** 검색 결과 하나를 장소로 등록 (확인필요·직접 추가) */
  addManualPlace: (query: string, kakaoId: string): Promise<{ place: Place }> =>
    post('/api/places/manual', { query, kakaoId }),

  /** 작업 진행 상태. stage: fetch | extract | verify | geocode | done */
  getSnsAnalysisJob: (jobId: string): Promise<{ stage: string; result?: SnsAnalysisResult; error?: { status: number; message: string } }> =>
    request(`/api/sns/analyze/jobs/${encodeURIComponent(jobId)}`),

  generateItinerary: (input: GenerateItineraryInput): Promise<GenerateItineraryResult> => {
    throwIfSimulated()
    // 로그인돼 있으면 토큰을 같이 보내 일정 소유자를 기록한다 (삭제 권한)
    let token: string | null = null
    try { token = JSON.parse(window.localStorage.getItem('gp:auth') || 'null')?.token ?? null } catch { /* 무시 */ }
    return request('/api/itinerary/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(input),
    })
  },

  /** 읽음 처리 — 화면은 낙관적으로 먼저 갱신하고 서버에는 비동기로 반영 */
  /** 회원 탈퇴 — 계정과 담은 곳·알림 삭제 */
  withdraw: (token: string): Promise<{ ok: boolean }> =>
    request('/api/auth/withdraw', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: '{}' }),

  /** 계정 알림 목록 (로그인 필요, 없으면 빈 배열) */
  getNotifications: (token: string): Promise<AppNotification[]> =>
    request('/api/notifications', { headers: { Authorization: `Bearer ${token}` } }),

  markNotificationRead: (id: string, token?: string): Promise<{ ok: boolean }> =>
    request(`/api/notifications/${id}/read`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: '{}' }),

  markAllNotificationsRead: (token?: string): Promise<{ ok: boolean }> =>
    request('/api/notifications/read-all', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: '{}' }),

  /** 장소 상세 — 소개·운영시간·쉬는 날·주차·문의·홈페이지·사진 (카카오 장소는 detail null) */
  getPlaceDetail: (placeId: string): Promise<{ place: Place; detail: PlaceDetail | null }> =>
    request(`/api/places/${encodeURIComponent(placeId)}`),

  /** 내가 다녀온 곳 */
  getMyVisits: (token: string): Promise<MyVisits> => request('/api/me/visits', { headers: { Authorization: `Bearer ${token}` } }),
  /** 다녀온 곳 표시·수정 */
  saveVisit: (token: string, body: { placeId: string; visitedOn?: string; rating?: number | null; note?: string; tripId?: string }): Promise<PlaceVisit> =>
    request('/api/me/visits', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }),
  /** 다녀온 곳 기록 지우기 */
  deleteVisit: (token: string, placeId: string): Promise<{ ok: boolean }> =>
    request(`/api/me/visits/${encodeURIComponent(placeId)}/delete`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: '{}' }),

  /** 뚜벅이 도착지 후보 — 고른 장소에서 가까운 역·터미널 */
  getHubs: (placeIds: string[], cities: string[] = []): Promise<{ hubs: Hub[] }> =>
    request(`/api/itinerary/hubs?placeIds=${encodeURIComponent(placeIds.slice(0, 60).join(','))}&cities=${encodeURIComponent(cities.join(','))}`),

  /** 이번 달에 가기 좋은 곳 (계절 테마별 묶음) */
  getSeasonCollections: (): Promise<SeasonCollections> => request('/api/places/season'),

  /** 일정 장소의 그날 혼잡도 (관광공사 집중률 예측) */
  getTripCrowd: (id: string): Promise<TripCrowd> => request(`/api/trips/${encodeURIComponent(id)}/crowd`),

  /** 한 장소의 오늘부터 7일 혼잡도 */
  getPlaceCrowd: (placeId: string): Promise<PlaceCrowd> => request(`/api/places/${encodeURIComponent(placeId)}/crowd`),

  /** 한 장소의 오늘부터 5일 날씨와 기상특보 */
  getPlaceWeather: (placeId: string): Promise<PlaceForecast> => request(`/api/places/${encodeURIComponent(placeId)}/weather`),

  /** 한 장소 근처의 대신 갈 만한 곳 — 관광공사 위치기반 조회 (실패하면 서버가 카탈로그로 대신 찾음) */
  getNearbyPlaces: (placeId: string, exclude: string[] = [], opts: { indoor?: boolean; limit?: number } = {}): Promise<{ source: 'tourapi' | 'catalog'; places: Place[] }> =>
    request(`/api/places/${encodeURIComponent(placeId)}/nearby?exclude=${encodeURIComponent(exclude.join(','))}${opts.indoor ? '&indoor=1' : ''}${opts.limit ? `&limit=${opts.limit}` : ''}`),

  /** 하루 일정의 장소 하나를 다른 곳으로 바꾸고, 그날 시각·이동을 서버에서 다시 계산 */
  replaceTripPlace: (tripId: string, body: { day: number; fromPlaceId: string; toPlaceId: string }): Promise<Itinerary> => {
    let token: string | null = null
    try { token = JSON.parse(window.localStorage.getItem('gp:auth') || 'null')?.token ?? null } catch { /* 무시 */ }
    return request(`/api/trips/${encodeURIComponent(tripId)}/replace`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    })
  },

  /** 저장된 일정 단건 (기기에 없을 때 — 새로고침/공유 링크) */
  getTrip: (id: string): Promise<GenerateItineraryResult> => request(`/api/trips/${encodeURIComponent(id)}`),

  /** 일정의 날짜별·장소별 날씨 예보 (오늘부터 16일 안의 날짜만) */
  getTripWeather: (id: string): Promise<TripWeather> => request(`/api/trips/${encodeURIComponent(id)}/weather`),

  /** 일정 삭제 (WAF가 DELETE를 막아 POST 사용) */
  deleteTrip: (id: string, token?: string | null): Promise<{ ok: boolean }> =>
    request(`/api/trips/${encodeURIComponent(id)}/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: '{}',
    }),

  /** 게스트(체험) 계정 — 24시간 유효 */
  loginGuest: (): Promise<AuthResponse> => post('/api/auth/guest', {}),

  /** 카카오 인가코드 → JWT */
  loginKakao: (code: string): Promise<AuthResponse> => post('/api/auth/kakao', { code }),

  /** Apple identityToken → JWT (iOS 앱 전용) */
  loginApple: (credential: AppleCredential): Promise<AuthResponse> => post('/api/auth/apple', credential),

  /** Google ID 토큰 → JWT (안드로이드 앱 Credential Manager · 웹 GIS 버튼 공용) */
  loginGoogle: (idToken: string): Promise<AuthResponse> => post('/api/auth/google', { idToken }),

  /** 계정 상태 조회 — 없으면 null */
  getMyState: (token: string): Promise<ServerUserState | null> =>
    request('/api/me/state', { headers: { Authorization: `Bearer ${token}` } }),

  /** 계정 상태 저장 (클라이언트가 병합한 최종본) */
  saveMyState: (token: string, state: ServerUserStateInput): Promise<{ ok: boolean }> =>
    request('/api/me/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(state),
    }),

  /** 내 취향 — 담은 곳·일정·분석한 링크 집계 (로그인 필요) */
  getMyTaste: (token: string): Promise<TasteProfile> =>
    request('/api/me/taste', { headers: { Authorization: `Bearer ${token}` } }),

  /** AI챗봇에게 묻기 — messages 의 마지막이 이번 질문. candidateIds 는 기기의 현재 담은 곳 (답이 오래 걸려 제한 시간을 늘린다) */
  askChat: (token: string, messages: ChatTurn[], candidateIds: string[]): Promise<ChatReply> =>
    request('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ messages, candidateIds }),
      timeoutMs: 70_000,
    }),

  /** 세션 유효성 확인 (토큰 만료 시 401) */
  me: (token: string): Promise<{ id: number; nickname: string; profile_image: string | null; token?: string }> =>
    request('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } }),
}
