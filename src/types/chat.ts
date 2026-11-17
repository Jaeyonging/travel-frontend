import type { Festival, Place } from './domain'

/** GET /api/me/taste — 담은 곳·일정·분석한 링크로 집계한 내 취향 */
export interface TasteProfile {
  /** 취향을 말할 만큼 데이터가 쌓였는지 (false 면 아래 목록은 비어 있다) */
  ready: boolean
  counts: { saved: number; trips: number; links: number }
  /** 좋아하는 테마 (바다·카페·전시 등), share 는 0~1 */
  themes: { id: string; label: string; share: number }[]
  categories: { id: string; label: string; share: number }[]
  cities: { city: string; count: number }[]
  /** 성향 (실내 위주, 여유로운 일정 등) */
  traits: string[]
  /** 한 줄 요약 */
  summary: string
}

/** POST /api/chat 로 보내는 대화 한 줄 */
export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
  /** 그 답에서 카드로 보여준 장소 (이어 묻기용) */
  placeIds?: string[]
  /** 그 답에서 카드로 보여준 축제 */
  festivalIds?: string[]
}

/** POST /api/chat 응답 */
export interface ChatReply {
  reply: string
  /** 답에서 언급한 장소 (우리 DB 에 있는 것만) */
  places: Place[]
  /** 답에서 알려준 축제 */
  festivals?: Festival[]
  /** 카드에 쓰는 한 줄 소개 (장소·축제 id → 글) */
  intros?: Record<string, string>
  /** 내 취향 위주로 찾았을 때만 — 어떤 취향을 썼는지 */
  taste: { labels: string[] } | null
  /** 오늘 남은 질문 수 */
  remaining: number
}
