import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api } from '@/lib/api'
import { androidGoogleSignIn, iosGoogleSignIn, isAndroidApp, isIosGoogleApp, isLegacyAndroidApp, isNativeApp, native } from '@/lib/native'
import type { AuthResponse, AuthUser } from '@/types'

const STORAGE_KEY = 'gp:auth'

/** 카카오 REST API 키 — 미설정이면 카카오 로그인은 "준비 중" 상태 */
const KAKAO_REST_KEY = import.meta.env.VITE_KAKAO_REST_KEY as string | undefined
/** Google OAuth 웹 클라이언트 ID — 브라우저 GIS 버튼용. 미설정이면 브라우저에서는 Google 로그인 숨김 */
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

interface StoredSession {
  token: string
  user: AuthUser
}

export interface AuthValue {
  user: AuthUser | null
  /** 서버 동기화용 JWT (비로그인 null) */
  token: string | null
  isLoggedIn: boolean
  /** 카카오 키가 설정돼 있어 실제 카카오 로그인이 가능한지 */
  kakaoReady: boolean
  /** 카카오 로그인 페이지로 이동 (kakaoReady가 false면 false 반환) */
  startKakaoLogin: () => boolean
  /** iOS 앱 안이라 Apple 로그인을 쓸 수 있는지 (App Store 규정상 카카오 로그인과 함께 제공) */
  appleReady: boolean
  loginGuest: () => Promise<AuthUser>
  loginKakao: (code: string) => Promise<AuthUser>
  /** Apple 로그인 — 네이티브 시트 → identityToken → 서버 검증. 취소하면 code 'cancelled'로 reject */
  loginApple: () => Promise<AuthUser>
  /** Google 로그인을 쓸 수 있는지 — 안드로이드 앱(브리지 있음)이거나, 브라우저에 웹 클라이언트 ID가 있을 때. iOS 앱·구버전 안드로이드 앱은 false */
  googleReady: boolean
  /** 브라우저 GIS 버튼용 클라이언트 ID (googleReady && !isAndroidApp() 일 때 사용) */
  googleClientId: string | null
  /** Google 로그인 — 안드로이드 앱은 네이티브 계정 선택창에서 ID 토큰을 받고(인자 없음), 브라우저는 GIS 버튼이 준 idToken을 넘긴다. 취소하면 code 'cancelled' */
  loginGoogle: (idToken?: string) => Promise<AuthUser>
  logout: () => void
  /** 회원 탈퇴 후 로그아웃 */
  withdraw: () => Promise<void>
  /** 세션이 만료돼 자동으로 로그아웃된 상태 (다시 로그인하면 사라짐) */
  expired: boolean
}

const AuthContext = createContext<AuthValue | null>(null)

function readSession(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as StoredSession) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() => readSession())
  const EXPIRED_KEY = 'gp:auth-expired'
  const [expired, setExpired] = useState<boolean>(() => window.localStorage.getItem(EXPIRED_KEY) === '1')

  const save = useCallback((next: StoredSession | null) => {
    setSession(next)
    if (next) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    else window.localStorage.removeItem(STORAGE_KEY)
  }, [])

  // 앱 시작 시 토큰 유효성 확인 — 만료(게스트 24시간)면 조용히 로그아웃
  useEffect(() => {
    const current = readSession()
    if (!current) return
    api
      .me(current.token)
      .then((me) => {
        // 서버가 새 토큰을 주면(만료 임박) 교체 저장
        if (me.token) save({ ...current, token: me.token })
      })
      .catch((e: unknown) => {
        const status = (e as { status?: number })?.status
        if (status === 401 || status === 404) {
          // 만료·삭제된 세션: 로그아웃하되 기기 데이터는 지우지 않는다 (스토어가 이 표시를 본다)
          window.localStorage.setItem(EXPIRED_KEY, '1')
          setExpired(true)
          save(null)
        }
        // 네트워크 오류 등은 세션 유지
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const applyLogin = useCallback(
    (res: AuthResponse) => {
      window.localStorage.removeItem(EXPIRED_KEY)
      setExpired(false)
      save({ token: res.token, user: res.user })
      return res.user
    },
    [save],
  )

  const loginGuest = useCallback(async () => applyLogin(await api.loginGuest()), [applyLogin])
  const loginKakao = useCallback(
    async (code: string) => applyLogin(await api.loginKakao(code)),
    [applyLogin],
  )
  const loginApple = useCallback(async () => {
    const bridge = native()
    if (!bridge) throw new Error('Apple 로그인은 iOS 앱에서만 쓸 수 있어요.')
    const credential = await bridge.signInWithApple()
    return applyLogin(await api.loginApple(credential))
  }, [applyLogin])

  const loginGoogle = useCallback(
    async (idToken?: string) => {
      const token = idToken || (isIosGoogleApp() ? await iosGoogleSignIn() : await androidGoogleSignIn())
      return applyLogin(await api.loginGoogle(token))
    },
    [applyLogin],
  )

  const startKakaoLogin = useCallback(() => {
    if (!KAKAO_REST_KEY) return false
    const redirectUri = `${window.location.origin}/auth/kakao`
    window.location.href =
      'https://kauth.kakao.com/oauth/authorize' +
      `?client_id=${KAKAO_REST_KEY}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code`
    return true
  }, [])

  const logout = useCallback(() => save(null), [save])
  const withdraw = useCallback(async () => {
    if (session?.token) await api.withdraw(session.token)
    save(null)
  }, [session, save])

  const value = useMemo<AuthValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isLoggedIn: Boolean(session),
      kakaoReady: Boolean(KAKAO_REST_KEY),
      startKakaoLogin,
      appleReady: isNativeApp(),
      loginGuest,
      loginKakao,
      loginApple,
      googleReady: isAndroidApp() || isIosGoogleApp() || (Boolean(GOOGLE_CLIENT_ID) && !isNativeApp() && !isLegacyAndroidApp()),
      googleClientId: GOOGLE_CLIENT_ID ?? null,
      loginGoogle,
      logout,
      withdraw,
      expired,
    }),
    [session, startKakaoLogin, loginGuest, loginKakao, loginApple, loginGoogle, logout, withdraw, expired],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth는 AuthProvider 안에서만 사용할 수 있습니다.')
  return value
}
