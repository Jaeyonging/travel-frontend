import type {
  AppNotification,
  Festival,
  Itinerary,
  Place,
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

/** 일정 생성 요청 */
export interface GenerateItineraryInput {
  placeIds: string[]
  condition: TripCondition
}
export type GenerateItineraryResult = Itinerary
