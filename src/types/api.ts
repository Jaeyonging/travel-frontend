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

/** 날씨 종류 (서버 lib/weather.js 가 WMO 코드를 묶어 준다) */
export type WeatherKind = 'sun' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm'

/** 하루 날씨 */
export interface DailyWeather {
  kind: WeatherKind
  label: string
  tmax: number
  tmin: number
  /** 강수 확률 % (없으면 null) */
  pop: number | null
  rainMm: number
  snowCm: number
  /** 최대 풍속 m/s */
  windMax: number | null
}

/** 일정의 한 장소가 그날 맞는 날씨 — 장소 좌표·고도 기준 */
export interface PlaceWeather extends DailyWeather {
  placeId: string
  /** 해발 고도 m */
  elevation: number | null
  /** 이 날 값의 출처: 기상청 단기예보(kma) / 고도 보정 예보(om) */
  source?: 'kma' | 'om'
  /** 시간대별(06~23시) */
  hours: { h: number; kind: WeatherKind; temp: number; pop: number | null }[]
}

export interface TripWeatherDay {
  day: number
  date: string
  /** 예보 범위(오늘부터 16일) 밖이면 false */
  available: boolean
  /** 그날 들르는 곳을 합친 값 + 주의 낱말(눈·비·강풍·한파·폭염) */
  summary?: DailyWeather & { cautions: string[] }
  /** 출처 표기 (예: '기상청', '기상청 · Open-Meteo') */
  source?: string
  /** 그날 들르는 곳에 걸린 기상특보 (예: '대설주의보', '대설 예비특보') */
  alerts?: string[]
  places: PlaceWeather[]
}

/** 다녀온 곳 기록 한 건 (나만 본다) */
export interface PlaceVisit {
  placeId: string
  name: string
  city: string
  category: string
  image: string
  /** YYYY-MM-DD (모르면 null) */
  visitedOn: string | null
  /** 1~5 (안 매겼으면 null) */
  rating: number | null
  note: string
  tripId: string | null
}
/** GET /api/me/visits */
export interface MyVisits {
  visits: PlaceVisit[]
  /** 시군 → 다녀온 곳 수 */
  cities: Record<string, number>
}

/** 뚜벅이 도착지 후보 (역·터미널·공항) */
export interface Hub {
  id: string
  name: string
  type: 'train' | 'bus' | 'air'
  city: string
  lat: number
  lng: number
  /** 고른 장소에서 가장 가까운 거리 km */
  distanceKm: number | null
}

/** GET /api/places/season — 이번 달에 가기 좋은 곳 (계절 테마별 묶음) */
export interface SeasonCollections {
  season: { id: 'winter' | 'spring' | 'summer' | 'autumn'; label: string }
  themes: { id: string; title: string; places: Place[] }[]
}

/** 혼잡도 — 관광공사 관광지 집중률 예측 (busy 붐빔 / normal 보통 / calm 여유) */
export type CrowdLevel = 'busy' | 'normal' | 'calm'
export interface CrowdDay {
  date: string
  /** 0~100 */
  rate: number
  level: CrowdLevel
  label: string
}
/** GET /api/places/:id/crowd — 자료가 없는 장소는 days 가 비어 있다 */
export interface PlaceCrowd {
  source: string
  days: CrowdDay[]
}
/** GET /api/trips/:id/crowd — 자료가 있는 장소만 실린다 */
export interface TripCrowd {
  source: string
  days: { day: number; date: string; places: { placeId: string; rate: number; level: CrowdLevel; label: string }[] }[]
}

/** GET /api/places/:id/weather — 한 장소의 오늘부터 며칠치 날씨 */
export interface PlaceForecast {
  available: boolean
  source: string
  /** 이 기간에 이 장소에 걸린 기상특보 */
  alerts: string[]
  days: (DailyWeather & { date: string; cautions: string[]; alerts: string[] })[]
}

/** GET /api/trips/:id/weather */
export interface TripWeather {
  available: boolean
  source: string
  forecastDays?: number
  fetchedAt?: string | null
  days: TripWeatherDay[]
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
