import { useEffect } from 'react'
import { useAuth } from '@/features/auth'
import { pushCapable, syncPushRegistration } from '@/lib/push'

/**
 * 앱 안에서 기기 푸시 토큰을 서버에 등록하고, 로그인·로그아웃·토큰 갱신 때 다시 맞춘다.
 * 화면은 없다. 브라우저에서는 브리지가 없어 아무 일도 하지 않는다.
 */
export default function PushRegistrar() {
  const { token } = useAuth()

  useEffect(() => {
    if (!pushCapable()) return
    void syncPushRegistration(token)
    // 앱이 새 토큰을 받으면(첫 권한 허용·토큰 교체) 알려준다 — AppBridge.deliverPushToken / NativeBridge
    window.__onPushToken = () => { void syncPushRegistration(token) }
    return () => { window.__onPushToken = undefined }
  }, [token])

  return null
}
