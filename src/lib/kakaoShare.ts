/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Itinerary, Place } from '@/types'

// 카카오톡 공유는 카카오 JS SDK(무료·무제한). 공유 메시지에 앱 이름이 붙으므로
// 서비스 앱(강원 플랜잇)의 JS 키를 우선 쓰고, 없으면 지도 키로 폴백. SDK 자체가 없으면 Web Share → 링크 복사.
const JS_KEY = (import.meta.env.VITE_KAKAO_SHARE_JS_KEY || import.meta.env.VITE_KAKAO_MAP_JS_KEY) as
  | string
  | undefined
const SDK_URL = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js'

let loading: Promise<any> | null = null
function loadKakaoSdk(): Promise<any> {
  const w = window as any
  if (!JS_KEY) return Promise.reject(new Error('카카오 JS 키 미설정'))
  if (w.Kakao?.isInitialized?.()) return Promise.resolve(w.Kakao)
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SDK_URL
    s.async = true
    s.onload = () => {
      try {
        if (!w.Kakao.isInitialized()) w.Kakao.init(JS_KEY)
        resolve(w.Kakao)
      } catch (e) {
        reject(e)
      }
    }
    s.onerror = () => {
      loading = null
      reject(new Error('카카오 SDK 로드 실패'))
    }
    document.head.appendChild(s)
  })
  return loading
}

/** 앱 진입/일정 화면 진입 시 미리 불러둔다 — 클릭 순간 바로 카카오톡을 열 수 있게 (모바일은 사용자 제스처 직후에만 앱 열기 허용) */
export function preloadKakaoShare() {
  void loadKakaoSdk().catch(() => {})
}

/** 앱(WebView) 안인지 — 여기서는 팝업이 열리지 않아 공유창을 같은 창에서 열어야 한다 */
function isWebView(): boolean {
  const w = window as any
  return Boolean(w.AndroidApp || w.KangwonNative)
}

/**
 * 카카오 SDK는 공유창을 `window.open(주소)`로 연다(kakao.min.js). 앱 WebView는 팝업을 무시해
 * 버튼을 눌러도 아무 일이 없었다 — 열려던 주소를 가로채 같은 창에서 연다. 브라우저에서는 손대지 않는다.
 * SDK가 공유 주소를 비동기로 받아 오므로(short_key) 잠시 뒤에 원래 window.open을 돌려놓는다.
 */
function openInSameWindow(run: () => void) {
  const w = window as any
  const original = w.open
  w.open = (url?: string | URL, ...rest: unknown[]) => {
    const href = typeof url === 'string' ? url : url?.toString()
    if (href && href.includes('kakao.com')) {
      window.location.href = href
      return null
    }
    return original.call(window, url as any, ...(rest as []))
  }
  try {
    run()
  } finally {
    window.setTimeout(() => {
      w.open = original
    }, 10000)
  }
}

export type ShareResult = 'kakao' | 'native' | 'copied'

/** 일정 공유 — 카카오톡 카드 → 기기 공유 시트 → 링크 복사 */
export async function shareItinerary(
  itinerary: Itinerary,
  getPlace: (id: string) => Place | undefined,
): Promise<ShareResult> {
  const url = `${window.location.origin}/plan/${encodeURIComponent(itinerary.id)}`
  const places = itinerary.days.flatMap((d) => d.items).map((it) => getPlace(it.placeId)).filter(Boolean) as Place[]
  const names = places.slice(0, 4).map((p) => p.name).join(' · ') + (places.length > 4 ? ` 외 ${places.length - 4}곳` : '')
  const rawImage = places.find((p) => p.image.startsWith('http'))?.image
  // 카카오 카드 이미지는 공개 https여야 함 — 우리 프록시(WebP 800px)로 가볍게
  const image = rawImage ? `${window.location.origin}/img?u=${encodeURIComponent(rawImage)}&w=800` : undefined
  const description = `${itinerary.startDate} ~ ${itinerary.endDate} · ${names}`

  const payload = {
    objectType: 'feed',
    content: {
      title: itinerary.title,
      description,
      imageUrl: image ?? `${window.location.origin}/icon-512.png`,
      link: { mobileWebUrl: url, webUrl: url },
    },
    buttons: [{ title: '일정 보기', link: { mobileWebUrl: url, webUrl: url } }],
  }

  // SDK가 이미 떠 있으면 await 없이 동기적으로 호출 — 제스처 컨텍스트를 잃지 않게
  const w = window as any
  const ready = w.Kakao?.isInitialized?.() ? w.Kakao : null
  const webView = isWebView()
  if (!ready && !webView) preloadKakaoShare() // 다음 클릭을 위해 준비
  try {
    if (ready) {
      if (webView) openInSameWindow(() => ready.Share.sendDefault(payload))
      else ready.Share.sendDefault(payload)
      return 'kakao'
    }
    // 앱은 팝업 대신 같은 창으로 이동하므로 제스처가 필요 없다 — SDK를 기다렸다 열어도 된다
    if (webView) {
      const Kakao = await loadKakaoSdk()
      openInSameWindow(() => Kakao.Share.sendDefault(payload))
      return 'kakao'
    }
    throw new Error('sdk-not-ready') // 지금은 기기 공유 시트로 (await하면 제스처를 잃어 아무 반응이 없게 됨)
  } catch {
    /* SDK 없음/차단 → 아래 폴백 */
  }

  if (navigator.share) {
    try {
      await navigator.share({ title: itinerary.title, text: description, url })
      return 'native'
    } catch {
      /* 사용자가 취소했거나 미지원 */
    }
  }
  await navigator.clipboard.writeText(url)
  return 'copied'
}
