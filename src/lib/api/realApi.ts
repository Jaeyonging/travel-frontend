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
  SnsQuota,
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

  /** 분석을 백그라운드 작업으로 시작. 이미 분석된 링크면 result가 바로 옴 (note가 있으면 항상 새로 분석) */
  startSnsAnalysis: (url: string, token?: string | null, note?: string): Promise<{ result?: SnsAnalysisResult; jobId?: string; stage?: string }> => {
    throwIfSimulated()
    return request('/api/sns/analyze/start', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ url, ...(note ? { note } : {}) }) })
  },

  /** 오늘 남은 링크 분석 횟수 (게스트는 IP, 회원은 계정 기준) */
  getSnsQuota: (token?: string | null): Promise<SnsQuota> =>
    request('/api/sns/quota', { headers: token ? { Authorization: `Bearer ${token}` } : {} }),

  /** 모두가 분석한 링크 — 이미 분석된 링크는 열어도 횟수가 들지 않는다 */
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

  /** 한 장소 근처의 대신 갈 만한 곳 — 관광공사 위치기반 조회 (실패하면 서버가 카탈로그로 대신 찾음) */
  getNearbyPlaces: (placeId: string, exclude: string[] = []): Promise<{ source: 'tourapi' | 'catalog'; places: Place[] }> =>
    request(`/api/places/${encodeURIComponent(placeId)}/nearby?exclude=${encodeURIComponent(exclude.join(','))}`),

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

  /** 세션 유효성 확인 (토큰 만료 시 401) */
  me: (token: string): Promise<{ id: number; nickname: string; profile_image: string | null; token?: string }> =>
    request('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } }),
}
