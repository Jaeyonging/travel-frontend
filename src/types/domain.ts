export type Verification = 'confirmed' | 'likely' | 'needs_check'
export type PlaceCategory = 'attraction' | 'food' | 'cafe' | 'culture' | 'stay'
export type PlaceSource = 'sns' | 'recommend' | 'manual'
export type SnsPlatform = 'youtube' | 'instagram' | 'web'
export type TransportMode = 'car' | 'transit'
export type CompanionType = 'solo' | 'couple' | 'family' | 'friends' | 'pet'
export type TripPace = 'relaxed' | 'normal' | 'packed'
export type SlotType = 'meal' | 'activity' | 'stay'

export interface Place {
  id: string
  name: string
  category: PlaceCategory
  city: string
  regionId: string
  address: string
  lat: number
  lng: number
  verification: Verification
  contentTypeName: string | null
  contentId: string | null
  rating: number
  reviewCount: number
  /** 링크 분석에서 이 장소가 나온 콘텐츠 수 (탐색 정렬용, 0이면 없음) */
  popularity?: number
  stayMinutes: number
  openHours: string
  tags: string[]
  summary: string
  image: string
  source: PlaceSource
  sourceContentId?: string
  indoor: boolean
  /** 반려동물 동반 가능 — 관광공사 반려동물 동반여행 정보에 있는 곳만 true (없으면 생략) */
  pet?: boolean
}

/** 반려동물 동반 조건 (관광공사 반려동물 동반여행 detailPetTour2). 값이 없는 항목은 빈 문자열 */
export interface PetInfo {
  /** 동반 구역 (예: 전구역 동반가능) */
  type: string
  /** 동반 가능 동물 (예: 전 견종 동반 가능) */
  animals: string
  /** 필요 사항 (예: 목줄 착용) */
  need: string
  /** 기타 안내 (여러 줄) */
  etc: string
  facility: string
  rental: string
}

/** 장소 상세 — 관광공사 공통·소개·이미지 정보 (GET /api/places/:id). 값이 없는 항목은 빈 문자열 */
export interface PlaceDetail {
  overview: string
  homepage: string
  tel: string
  openHours: string
  restDate: string
  parking: string
  images: string[]
  /** 반려동물 동반 조건 — 동반 가능 장소이고 받아 둔 경우만 */
  pet?: PetInfo | null
}

export interface Region {
  id: string
  name: string
  emoji: string
  color: string
  cities: string[]
  description: string
  avgMoveMinutes: number
}

export interface SnsContent {
  id: string
  platform: SnsPlatform
  url: string
  title: string
  channel: string
  thumbnail: string
  publishedAt: string
  views: number
  hashtags: string[]
  analyzedAt: string
  extractedPlaceIds: string[]
  signals: string[]
  /** 이 분석에서 장소마다의 확실도 (이름이 똑같으면 확정, 비슷하면 유력, 카카오에서 찾으면 확인필요). 옛 분석엔 없음 */
  matchLevels?: Record<string, Verification>
  /** 영상에서 장소가 처음 나오는 초 (자막·챕터·화면 글자 근거가 있는 장소만). 영상이 아니거나 옛 분석엔 없음 */
  mentionTimes?: Record<string, number>
  /** 유튜브 챕터 (시작 초·제목). 챕터가 없는 영상·옛 분석엔 없음 */
  chapters?: { start: number; title: string }[]
  /** 결과 화면 안내 (예: 20분 넘는 영상이라 음성 받아쓰기를 건너뜀). 없으면 생략 */
  notice?: string
}

export interface MoveInfo {
  distanceKm: number
  minutes: number
  mode: 'car' | 'walk' | 'transit'
  /** 실도로 경로 [lat, lng][] — 카카오 길찾기 결과가 있을 때만 (없으면 직선) */
  path?: [number, number][]
  /** Day 첫 장소의 이동 — 전날 마지막 장소에서 출발 */
  fromPrevDay?: boolean
  /** 대중교통(도시 간) — 공공데이터(TAGO) 시외버스·열차 시간표 */
  transit?: TransitInfo
}

export interface TransitLeg {
  type: 'bus' | 'train'
  from: string
  to: string
  durationMin: number | null
  count: number
  firstDep: string
  lastDep: string
  /** 출발 시각 목록 (최대 40개) */
  departures: string[]
  grades: string[]
  fare: number | null
  /** 해당 방향 시간표가 없어 역방향 기준으로 추정 */
  timetableMissing: boolean
  /** 여행일 시간표가 아직 없어 현재 운행 시간표로 대신함 */
  approxDate?: boolean
}

export interface TransitInfo {
  legs: TransitLeg[]
  /** 시내 구간의 택시 어림 (대중교통 일정, 시외 시간표가 없는 구간) */
  taxi?: { fare: number; minutes: number }
}

export interface ItineraryItem {
  placeId: string
  /** 담은 곳이 아니라 비는 시간을 채우려고 플래너가 넣은 주변 추천 */
  recommended?: boolean
  startTime: string
  endTime: string
  slot: SlotType
  note: string
  moveFromPrev: MoveInfo | null
}

export interface ItineraryDay {
  day: number
  date: string
  label: string
  items: ItineraryItem[]
}

export interface ItineraryWarning {
  level: 'info' | 'warn'
  title: string
  detail: string
}

export interface ItinerarySummary {
  totalPlaces: number
  totalDistanceKm: number
  totalMoveMinutes: number
  snsPlaceRatio: number
  /** 뚜벅이 도착지(역·터미널) — 첫날 여기서 출발하고 마지막에 여기로 돌아간다 */
  arrival?: {
    id: string
    name: string
    lat: number
    lng: number
    returnMinutes?: number
    returnKm?: number
    returnMode?: 'car' | 'walk' | 'transit'
    returnTaxiFare?: number
  }
}

export interface Itinerary {
  id: string
  title: string
  startDate: string
  endDate: string
  regionId: string
  transport: string
  companion: string
  themes: string[]
  createdAt: string
  summary: ItinerarySummary
  warnings: ItineraryWarning[]
  days: ItineraryDay[]
}

export interface Festival {
  id: string
  title: string
  city: string
  period: string
  place: string
  image: string
  matchedDate: boolean
  /*
   * 아래는 축제 상세 시트용. 관광공사 행사정보에 값이 없는 축제가 있어 전부 선택 항목이고,
   * 화면에서는 값이 있는 줄만 그린다.
   */
  addr?: string
  lat?: number | null
  lng?: number | null
  tel?: string
  homepage?: string
  overview?: string
  startDate?: string
  endDate?: string
}

export interface TripCondition {
  cities: string[]
  startDate: string
  endDate: string
  transport: TransportMode
  companion: CompanionType
  themes: string[]
  pace: TripPace
  /** 대중교통일 때 도착하는 역·터미널 id (없으면 안 정함) */
  arrivalHub?: string
}

export type NotificationType =
  | 'analysis'
  | 'verification'
  | 'festival'
  | 'trip'
  | 'recommend'
  | 'share'

/** 앱 알림 (DOM의 Notification과 이름이 겹치지 않도록 접두어를 붙였습니다) */
export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  body: string
  createdAt: string
  read: boolean
  /** 눌렀을 때 이동할 경로 */
  to: string
  /** 분석 알림에서 다시 열 SNS 링크 */
  snsUrl?: string
}
