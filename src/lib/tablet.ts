import { useSyncExternalStore } from 'react'

/**
 * 태블릿 판정 — 아이패드·안드로이드 태블릿(펼친 폴더블 포함)에서만 태블릿 화면을 쓴다.
 * 데스크톱은 폭이 넓어도 480px 모바일 화면 그대로다(마우스 기기라 여기서 걸러진다).
 *
 * 조건 셋을 모두 만족해야 한다:
 *  - 터치 기기 (키보드·트랙패드를 붙인 아이패드는 pointer 가 fine 으로 바뀔 수 있어 UA 로 한 번 더 본다)
 *  - 화면의 짧은 변이 600px 이상 (폰을 가로로 눕힌 것과 구분 — 창 높이는 키보드가 뜨면 줄어서 쓰지 않는다)
 *  - 지금 창 폭이 600px 이상 (아이패드 분할 화면의 좁은 창은 폰 화면으로)
 *
 * 맞으면 <html> 에 `tablet` 클래스를 붙인다. 스타일은 Tailwind `tablet:` 변형(tailwind.config.js)과
 * index.css 의 `.tablet` 변수(--tab-h 0, --rail-w)로 갈린다.
 */
const MIN = 600
/** 이 폭부터는 두 칸 화면(일정 결과: 왼쪽 일정 + 오른쪽 지도)을 쓴다 — 대개 태블릿 가로 */
const WIDE = 1000

function detect(): boolean {
  if (typeof window === 'undefined') return false
  const touch =
    window.matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 1 && /Android|iPad|Macintosh/.test(navigator.userAgent))
  if (!touch) return false
  const shortSide = Math.min(window.screen.width, window.screen.height)
  return shortSide >= MIN && window.innerWidth >= MIN
}

let current = false
let currentWide = false
const listeners = new Set<() => void>()

function sync() {
  const next = detect()
  const nextWide = next && window.innerWidth >= WIDE
  document.documentElement.classList.toggle('tablet', next)
  if (next === current && nextWide === currentWide) return
  current = next
  currentWide = nextWide
  listeners.forEach((fn) => fn())
}

/** 앱을 그리기 전에 한 번 부른다 (main.tsx) */
export function installTabletLayout() {
  if (typeof window === 'undefined') return
  sync()
  window.addEventListener('resize', sync)
  window.addEventListener('orientationchange', sync)
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** 지금 태블릿 화면인지 — 클래스만으로 안 되는 분기(탭바 숨김 등)에 쓴다 */
export function useIsTablet(): boolean {
  return useSyncExternalStore(subscribe, () => current, () => false)
}

/** 태블릿이면서 두 칸을 놓을 만큼 넓은지 (가로로 든 태블릿) */
export function useIsTabletWide(): boolean {
  return useSyncExternalStore(subscribe, () => currentWide, () => false)
}
