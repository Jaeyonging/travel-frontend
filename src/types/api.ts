import type {
  AppNotification,
  Festival,
  Itinerary,
  Place,
  PlaceCategory,
  Region,
  SnsContent,
  TripCondition,
} from './domain'

/** GET /api/bootstrap — 앱 첫 로딩 데이터 일괄 응답 */
export interface BootstrapData {
  places: Place[]
  regions: Region[]
  festivals: Festival[]
  snsContents: SnsContent[]
  /**
   * 홈의 '예시 결과 미리보기'에 쓰는 실제 분석 결과 한 건.
   * 서버가 미리 분석해 둔 공개 영상이라 사용자별 데이터가 아니다. 아직 없으면 null.
   */
  sample?: SnsContent | null
  /** 대표 일정 — 사용자별 데이터라 서버는 null을 내려주고, 앱이 기기 저장분에서 고른다 */
  itinerary: Itinerary | null
  itineraries: Itinerary[]
  notifications: AppNotification[]
}

/** GET /api/me/state — 계정에 저장된 사용자 상태 (콘텐츠·일정은 서버가 조립) */
export interface ServerUserState {
  candidateIds: string[]
  analyzedIds: string[]
  snsContents: SnsContent[]
  itineraries: Itinerary[]
  savedTripIds: string[]
  dayOrders: Record<string, string[]>
  condition: TripCondition | null
  /** 일정에서 뺀 장소 */
  excludedPlaceIds?: string[]
  /** 날짜별 시작 시각 */
  dayStarts?: Record<string, string>
  updatedAt: string
}

/** POST /api/me/state — id만 올린다 */
export interface ServerUserStateInput {
  candidateIds: string[]
  analyzedIds: string[]
  snsContentIds: string[]
  savedTripIds: string[]
  dayOrders: Record<string, string[]>
  condition: TripCondition | null
  excludedPlaceIds?: string[]
  dayStarts?: Record<string, string>
}

/** 로그인 사용자 */
export interface AuthUser {
  id: number
  nickname: string
  profileImage: string | null
  isGuest?: boolean
  /** 로그인 공급자 — 예전 세션에는 없을 수 있다(카카오로 간주) */
  provider?: 'kakao' | 'apple' | 'google' | 'guest'
}

/** POST /api/auth/kakao · /api/auth/apple · /api/auth/google · /api/auth/guest 응답 */
export interface AuthResponse {
  token: string
  user: AuthUser
}

/** SNS URL 분석 응답 */
export interface SnsAnalysisResult {
  content: SnsContent
  places: Place[]
}

/** GET /api/places/search — 카카오맵에서 찾은 강원도 장소 (아직 앱 목록에 없을 수 있음) */
export interface KakaoPlaceHit {
  kakaoId: string
  name: string
  address: string
  lat: number
  lng: number
  category: PlaceCategory
  city: string
  /** 이미 앱 목록에 있는 장소면 그 id — 등록 없이 바로 담는다 */
  existingId: string | null
}

/** GET /api/insights — 강원 여행 수요 인사이트 (익명 집계, B2G) */
export interface InsightPlace {
  id: string
  name: string
  city: string
  category: PlaceCategory
  count: number
  /** 일정에 담긴 장소만 — 전체 일정 대비 % */
  rate?: number
}

export interface Insights {
  generatedAt: string
  /** 장소 순위에 오르는 최소 건수 (한 사람의 기록이 드러나지 않게) */
  minCount: number
  totals: { links: number; trips: number; picks: number; linkPlaces: number }
  snsPlaces: InsightPlace[]
  tripPlaces: InsightPlace[]
  cities: { city: string; regionId: string; linkMentions: number; tripPicks: number }[]
  regionThemes: { regionId: string; regionName: string; trips: number; themes: { theme: string; count: number }[] }[]
  months: { month: string; trips: number; links: number }[]
  companions: { key: string; count: number }[]
  transports: { key: string; count: number }[]
}

/** 일정 생성 요청 */
export interface GenerateItineraryInput {
  placeIds: string[]
  condition: TripCondition
}
export type GenerateItineraryResult = Itinerary

/** 오늘 남은 링크 분석 횟수 — 게스트(로그인 안 함 포함) 하루 3번, 회원 5번. 한국 시간 0시 초기화 */
export interface SnsQuota {
  tier: 'guest' | 'member'
  limit: number
  used: number
  remaining: number
  /** 다음 초기화 시각 (ISO) */
  resetAt: string
}

/** 모두가 분석한 링크 한 건 */
export interface SnsLibraryItem {
  content: SnsContent
  placeCount: number
  /** 장소가 많은 도시 순 (최대 4) */
  cities: string[]
  /** 대표 장소 이름 (최대 3) */
  placeNames: string[]
}

export interface SnsLibraryPage {
  items: SnsLibraryItem[]
  hasMore: boolean
  page: number
  /** 도시 필터 칩 — 링크가 많은 도시 순 */
  cities: { city: string; count: number }[]
}
