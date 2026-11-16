/**
 * iOS 앱(WKWebView) 안에서만 존재하는 네이티브 브리지.
 * 앱이 문서 시작 시점에 window.KangwonNative를 주입한다 (kangwonPlan/NativeBridge.swift).
 * 브라우저·안드로이드 앱에서는 undefined이므로 항상 isNativeApp()으로 확인하고 쓴다.
 */
export interface AppleCredential {
  /** Apple이 발급한 identityToken(JWT) — 서버가 Apple 공개키로 검증 */
  identityToken: string
  authorizationCode?: string
  /** 앱이 만든 임의 문자열 원문 (토큰 안의 nonce는 이것의 SHA-256) */
  nonce: string
  /** 첫 로그인 때만 Apple이 내려주는 이름 */
  fullName?: { givenName?: string; familyName?: string } | null
}

interface KangwonNativeBridge {
  platform: 'ios'
  version: string
  build: string
  /** Sign in with Apple 시트를 띄우고 자격 증명을 돌려준다. 사용자가 취소하면 code가 'cancelled'인 Error */
  signInWithApple: () => Promise<AppleCredential>
  /** Google 로그인(시스템 브라우저 시트) → Google ID 토큰. 구글 로그인이 없는 구버전 iOS 앱에는 이 메서드가 없다 */
  signInWithGoogle?: () => Promise<{ idToken: string }>
  openStoreListing: () => Promise<void>
  /** APNs 기기 토큰(hex). 아직 권한을 안 물었거나 Apple 이 토큰을 안 줬으면 token null. 푸시 없는 구버전 앱에는 이 메서드가 없다 */
  getPushToken?: () => Promise<{ token: string | null; env: 'sandbox' | 'production' }>
  /** 알림 권한을 묻고(처음 한 번) 원격 알림 등록. 허용되면 토큰이 window.__onPushToken 으로 온다 */
  requestNotificationPermission?: () => Promise<{ status: string }>
  /** 알림 권한 상태 granted / denied / notDetermined */
  getNotificationStatus?: () => Promise<{ status: string }>
  /** iOS 설정 앱의 이 앱 알림 화면 열기 */
  openNotificationSettings?: () => Promise<void>
}

/**
 * 안드로이드 앱(WebView)이 주입하는 브리지 — Travelkangwon/AppBridge.kt (window.AndroidApp).
 * (다른 앱에서 공유한 링크는 안드로이드·iOS 모두 브리지가 아니라 /?shared=<URL> 로 들어온다 — lib/sharedLink.ts)
 * 자바 메서드라 동기 호출만 되므로, Google 로그인 결과는 앱이 window.__onGoogleSignIn 콜백으로 돌려준다.
 */
interface AndroidAppBridge {
  getVersionName(): string
  getVersionCode(): number
  getPackageName(): string
  openStoreListing(): void
  /** Google 계정 선택창(Credential Manager)을 띄운다. 구글 로그인이 없는 구버전 앱에는 이 메서드가 없다 */
  signInWithGoogle?: (requestId: string) => void
  /** FCM 등록 토큰. 아직 못 받았으면 null. 푸시 없는 구버전 앱에는 이 메서드가 없다 */
  getPushToken?: () => string | null
  /** 안드로이드 13+ 알림 권한 요청 (한 번만 묻는다). 토큰이 새로 생기면 window.__onPushToken 으로 알려준다 */
  requestNotificationPermission?: () => void
  /** 알림 권한 상태 granted / denied / notDetermined */
  getNotificationStatus?: () => string
  /** 시스템 설정의 이 앱 알림 화면 열기 */
  openNotificationSettings?: () => void
}

declare global {
  interface Window {
    KangwonNative?: KangwonNativeBridge
    AndroidApp?: AndroidAppBridge
    __onGoogleSignIn?: (requestId: string, idToken: string | null, error: string | null) => void
    /** 앱이 새 푸시 토큰을 받았을 때 (features/push/PushRegistrar 가 서버에 다시 등록) */
    __onPushToken?: (token: string) => void
  }
}

export function native(): KangwonNativeBridge | null {
  return (typeof window !== 'undefined' && window.KangwonNative) || null
}

/** iOS 앱 안에서 실행 중인지 */
export function isNativeApp(): boolean {
  return Boolean(native())
}

/** 사용자가 네이티브 시트를 닫아서 난 오류인지 (토스트를 띄우지 않는다) */
export function isNativeCancel(e: unknown): boolean {
  const code = (e as { code?: string; message?: string })?.code ?? (e as { message?: string })?.message
  return code === 'cancelled'
}

/** Google 로그인을 지원하는 iOS 앱 안에서 실행 중인지 */
export function isIosGoogleApp(): boolean {
  return typeof native()?.signInWithGoogle === 'function'
}

/** iOS 네이티브 Google 로그인 → ID 토큰. 사용자가 닫으면 code 'cancelled'인 Error */
export async function iosGoogleSignIn(): Promise<string> {
  const bridge = native()
  if (!bridge?.signInWithGoogle) throw new Error('Google 로그인은 앱에서만 쓸 수 있어요.')
  const result = await bridge.signInWithGoogle()
  return result.idToken
}

/** Google 로그인을 지원하는 안드로이드 앱 안에서 실행 중인지 */
export function isAndroidApp(): boolean {
  return typeof window !== 'undefined' && typeof window.AndroidApp?.signInWithGoogle === 'function'
}

/** 안드로이드 앱 안이긴 하지만 Google 로그인 브리지가 없는 구버전인지 (이때는 GIS 버튼도 띄우지 않는다 — WebView 안 구글 OAuth는 차단됨) */
export function isLegacyAndroidApp(): boolean {
  return typeof window !== 'undefined' && Boolean(window.AndroidApp) && !isAndroidApp()
}

const googlePending = new Map<string, { resolve: (idToken: string) => void; reject: (e: Error) => void }>()

/** 안드로이드 네이티브 Google 계정 선택창 → ID 토큰. 사용자가 닫으면 code 'cancelled'인 Error */
export function androidGoogleSignIn(): Promise<string> {
  const bridge = window.AndroidApp
  if (!bridge?.signInWithGoogle) return Promise.reject(new Error('Google 로그인은 앱에서만 쓸 수 있어요.'))
  if (!window.__onGoogleSignIn) {
    window.__onGoogleSignIn = (requestId, idToken, error) => {
      const pending = googlePending.get(requestId)
      if (!pending) return
      googlePending.delete(requestId)
      if (idToken) {
        pending.resolve(idToken)
      } else {
        const e = new Error(error || 'failed') as Error & { code?: string }
        if (error === 'cancelled') e.code = 'cancelled'
        pending.reject(e)
      }
    }
  }
  const requestId = Math.random().toString(36).slice(2)
  return new Promise((resolve, reject) => {
    googlePending.set(requestId, { resolve, reject })
    // 앱이 끝내 답을 주지 않으면 로그인 버튼들이 계속 잠겨 있으므로 45초 뒤에는 실패로 끝낸다
    window.setTimeout(() => {
      if (!googlePending.delete(requestId)) return
      reject(Object.assign(new Error('no_response'), { code: 'no_response' }))
    }, 45_000)
    bridge.signInWithGoogle!(requestId)
  })
}
