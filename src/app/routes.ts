/** 앱 내 경로를 한곳에서 관리합니다. */
export const ROUTES = {
  home: '/',
  explore: '/explore',
  saved: '/saved',
  trips: '/trips',
  my: '/my',
  kakaoCallback: '/auth/kakao',
  notifications: '/notifications',
  festivals: '/festivals',
  insights: '/insights',
  guide: '/guide',
  privacy: '/privacy',
  extractResult: '/extract/result',
  /** 분석한 링크 모아보기 (?tab=mine|all&q=&city=) */
  links: '/links',
  /** AI챗봇 대화 화면 */
  chat: '/chat',
  planNew: '/plan/new',
  plan: (id: string) => `/plan/${id}`,
  planPattern: '/plan/:id',
} as const
