import type { IconName } from '@/components/icon'

export interface TabItem {
  to: string
  label: string
  icon: IconName
  /** 이 탭이 켜진 것으로 보는 다른 주소들 (탭 안의 하위 화면) */
  also?: string[]
}

/**
 * 하단 탭 4개. '내 여행'은 일정(/trips)·담은 곳(/saved)·분석한 링크(/links)를 한 탭으로 묶은 것이고,
 * 세 화면의 주소는 예전 그대로다 (앱 알림·공유 링크·저장된 바로가기가 그 주소로 들어온다).
 */
export const TABS: TabItem[] = [
  { to: '/', label: '홈', icon: 'home' },
  { to: '/explore', label: '탐색', icon: 'compass' },
  { to: '/trips', label: '내 여행', icon: 'route', also: ['/saved', '/links'] },
  { to: '/my', label: 'MY', icon: 'user' },
]

/** '내 여행' 탭 안의 세 화면 */
export const TRIP_HUB_PATHS = ['/trips', '/saved', '/links']

const TAB_PATHS = TABS.flatMap((t) => [t.to, ...(t.also ?? [])])

export function isTabActive(tab: TabItem, pathname: string) {
  return pathname === tab.to || Boolean(tab.also?.includes(pathname))
}

/** 하단 탭이 숨겨지는 몰입형 화면 */
const FULLSCREEN_PREFIXES = ['/plan/new', '/extract/result', '/chat']

export function isFullscreenRoute(pathname: string) {
  return FULLSCREEN_PREFIXES.some((p) => pathname.startsWith(p))
}

/** 탭 화면은 0, 상세로 들어가는 화면은 1 — 전환 방향 판단용 */
export function routeDepth(pathname: string) {
  return TAB_PATHS.includes(pathname) ? 0 : 1
}
