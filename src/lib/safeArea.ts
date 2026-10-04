/**
 * 하단 안전영역(--safe-b) 보정 — 안드로이드 앱(WebView) 전용.
 *
 * 앱이 WebView를 시스템 내비게이션 바 위로 이미 올려 두었는데도(패딩) WebView가
 * env(safe-area-inset-bottom)에 그 바 높이를 그대로 알려주는 경우가 있다.
 * 그러면 탭바·ActionBar 밑에 바 높이만큼 흰 띠가 한 번 더 붙는다.
 * 제스처 바(약 16~24px)일 땐 티가 덜 나고, 뒤로가기·홈 버튼 바(약 48px)일 땐 탭바가 확 떠 보였다.
 *
 * WebView가 화면 바닥까지 내려와 있는지는 screen.height - innerHeight(가려지지 않고 빠진 높이)로 안다.
 * 빠진 높이만큼은 시스템 바가 WebView 밖에 있다는 뜻이라 안전영역에서 뺀다(상단 상태바부터 먼저 뺀다).
 * 브라우저·iOS 앱은 건드리지 않는다 — 그쪽은 CSS 기본값 env(safe-area-inset-bottom)를 그대로 쓴다.
 */
function readInsets(probe: HTMLElement) {
  const cs = getComputedStyle(probe)
  return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 }
}

export function installAndroidSafeArea() {
  if (typeof window === 'undefined' || !window.AndroidApp) return

  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
    'padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)'
  document.body.appendChild(probe)

  const apply = () => {
    const { top, bottom } = readInsets(probe)
    const hidden = Math.max(0, window.screen.height - window.innerHeight)
    // 시스템 바 중 WebView에 실제로 겹친 높이. 몇 px 반올림 오차는 무시한다
    const overlapped = top + bottom - hidden
    const safeBottom = overlapped <= 4 ? 0 : Math.min(bottom, overlapped)
    document.documentElement.style.setProperty('--safe-b', `${Math.round(safeBottom)}px`)
  }

  apply()
  window.addEventListener('resize', apply)
  window.addEventListener('orientationchange', apply)
}
