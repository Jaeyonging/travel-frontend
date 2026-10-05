/**
 * 앱 푸시 알림 — 안드로이드(FCM)·iOS(APNs) 기기 토큰을 네이티브 브리지에서 받아 서버(POST /api/push/register)에 등록한다.
 * 브라우저(PWA)에는 브리지가 없어 아무 일도 하지 않는다. 분석 완료·여행 전날 알림은 서버가 lib/push.js 로 보낸다.
 *
 * 기기 안 '여행 전날' 로컬 알림과 겹치지 않게: 서버가 이 기기에 보낼 수 있으면(로그인 + 서버 설정) localStorage
 * `gp:push-registered` 를 '1' 로 두고, 앱의 주입 스크립트가 그 값을 읽어 로컬 알림을 걸지 않는다.
 */
import { api } from '@/lib/api'

export type PushPlatform = 'android' | 'ios'
export interface PushDevice {
  token: string
  platform: PushPlatform
  /** iOS 만. Xcode 에서 바로 설치한 빌드는 sandbox, TestFlight·App Store 는 production */
  env?: 'sandbox' | 'production'
  appVersion?: string
}

export const PUSH_FLAG_KEY = 'gp:push-registered'

/** 푸시 토큰을 줄 수 있는 앱 안인지 (구버전 앱은 브리지에 메서드가 없다) */
export function pushCapable(): boolean {
  if (typeof window === 'undefined') return false
  return typeof window.AndroidApp?.getPushToken === 'function' || typeof window.KangwonNative?.getPushToken === 'function'
}

/** 지금 기기 토큰 (아직 없으면 null — 권한을 묻기 전이거나 네트워크 대기 중) */
export async function readPushDevice(): Promise<PushDevice | null> {
  try {
    const android = window.AndroidApp
    if (android && typeof android.getPushToken === 'function') {
      const token = android.getPushToken()
      if (!token) return null
      return { token, platform: 'android', appVersion: android.getVersionName?.() }
    }
    const ios = window.KangwonNative
    if (ios && typeof ios.getPushToken === 'function') {
      const r = await ios.getPushToken()
      if (!r?.token) return null
      return { token: r.token, platform: 'ios', env: r.env, appVersion: ios.version }
    }
  } catch {
    /* 브리지 오류는 푸시 없이 진행 */
  }
  return null
}

/** 알림 권한 요청 (안드로이드 13+ POST_NOTIFICATIONS, iOS requestAuthorization). 허용되면 앱이 토큰을 만들어 __onPushToken 으로 알려준다 */
export async function requestPushPermission(): Promise<void> {
  try {
    const android = window.AndroidApp
    if (android && typeof android.requestNotificationPermission === 'function') { android.requestNotificationPermission(); return }
    const ios = window.KangwonNative
    if (ios && typeof ios.requestNotificationPermission === 'function') await ios.requestNotificationPermission()
  } catch {
    /* 무시 */
  }
}

function setFlag(on: boolean) {
  try {
    if (on) localStorage.setItem(PUSH_FLAG_KEY, '1')
    else localStorage.removeItem(PUSH_FLAG_KEY)
  } catch {
    /* 무시 */
  }
}

let lastKey = ''

/**
 * 기기 토큰을 서버에 등록(또는 계정 변경 반영). 같은 토큰·같은 계정이면 다시 보내지 않는다.
 * @returns 서버가 이 기기에 실제로 보낼 수 있는지
 */
export async function syncPushRegistration(authToken: string | null, device?: PushDevice | null): Promise<boolean> {
  const d = device ?? (await readPushDevice())
  if (!d) return false
  const key = `${d.token}|${authToken ?? ''}`
  if (key === lastKey) {
    try { return localStorage.getItem(PUSH_FLAG_KEY) === '1' } catch { return false }
  }
  try {
    const r = await api.registerPush(d, authToken)
    lastKey = key
    setFlag(Boolean(r.serverPush))
    return Boolean(r.serverPush)
  } catch {
    return false
  }
}

/** 분석 요청 등에 붙일 토큰 (앱 밖이면 null) */
export async function currentPushToken(): Promise<string | null> {
  const d = await readPushDevice()
  return d?.token ?? null
}

export type PushStatus = 'granted' | 'denied' | 'notDetermined'

/** 앱의 알림 권한 상태. 브리지가 없거나(브라우저·구버전 앱) 모르면 null */
export async function readPushStatus(): Promise<PushStatus | null> {
  const norm = (v: unknown): PushStatus | null => (v === 'granted' || v === 'denied' || v === 'notDetermined' ? v : null)
  try {
    const android = window.AndroidApp
    if (android && typeof android.getNotificationStatus === 'function') return norm(android.getNotificationStatus())
    const ios = window.KangwonNative
    if (ios && typeof ios.getNotificationStatus === 'function') return norm((await ios.getNotificationStatus())?.status)
  } catch {
    /* 무시 */
  }
  return null
}

/** 시스템 설정의 이 앱 알림 화면을 연다 (권한을 한 번 거절한 뒤에는 앱에서 다시 물을 수 없다) */
export async function openPushSettings(): Promise<boolean> {
  try {
    const android = window.AndroidApp
    if (android && typeof android.openNotificationSettings === 'function') { android.openNotificationSettings(); return true }
    const ios = window.KangwonNative
    if (ios && typeof ios.openNotificationSettings === 'function') { await ios.openNotificationSettings(); return true }
  } catch {
    /* 무시 */
  }
  return false
}
