/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    kakao?: any
  }
}

export const KAKAO_MAP_KEY = import.meta.env.VITE_KAKAO_MAP_JS_KEY as string | undefined

let loading: Promise<any> | null = null

/** 카카오맵 SDK를 한 번만 주입하고, 준비되면 window.kakao.maps를 돌려준다 */
export function loadKakaoMaps(): Promise<any> {
  if (!KAKAO_MAP_KEY) return Promise.reject(new Error('VITE_KAKAO_MAP_JS_KEY 미설정'))
  if (window.kakao?.maps?.Map) return Promise.resolve(window.kakao.maps)
  if (loading) return loading

  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_MAP_KEY}&autoload=false`
    script.async = true
    script.onload = () => {
      if (!window.kakao?.maps) return reject(new Error('카카오맵 SDK 로드 실패'))
      window.kakao.maps.load(() => resolve(window.kakao.maps))
    }
    script.onerror = () => {
      loading = null
      reject(new Error('카카오맵 SDK 로드 실패 (도메인 미등록 또는 네트워크)'))
    }
    document.head.appendChild(script)
  })
  return loading
}
