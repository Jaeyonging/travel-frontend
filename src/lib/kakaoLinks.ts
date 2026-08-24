import type { Place } from '@/types'

type RouteBy = 'PUBLICTRANSIT' | 'CAR' | 'FOOT'

const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

/** 카카오맵 웹 길찾기 (출발·도착 채워진 상태로 열림, 수단 탭은 사용자가 선택) */
export function kakaoMapWebRouteUrl(from: Place, to: Place) {
  const enc = (p: Place) => `${encodeURIComponent(p.name)},${p.lat},${p.lng}`
  return `https://map.kakao.com/link/from/${enc(from)}/to/${enc(to)}`
}

/**
 * 카카오맵 앱으로 길찾기 열기 (대중교통/자동차/도보).
 * 모바일에선 앱 스킴을 먼저 시도하고, 앱이 없어 전환되지 않으면 웹 길찾기로 폴백.
 * 키나 API 호출이 필요 없는 카카오 공식 링크 방식.
 */
export function openKakaoRoute(from: Place, to: Place, by: RouteBy) {
  const web = kakaoMapWebRouteUrl(from, to)
  if (!isMobile()) {
    window.open(web, '_blank', 'noopener')
    return
  }
  const app = `kakaomap://route?sp=${from.lat},${from.lng}&ep=${to.lat},${to.lng}&by=${by}`
  const started = Date.now()
  const timer = window.setTimeout(() => {
    // 1.2초 안에 앱으로 넘어가지 않았으면(화면이 그대로면) 웹으로
    if (document.visibilityState === 'visible' && Date.now() - started < 2000) {
      window.location.href = web
    }
  }, 1200)
  window.addEventListener('pagehide', () => window.clearTimeout(timer), { once: true })
  window.location.href = app
}
