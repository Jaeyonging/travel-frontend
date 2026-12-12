import { useSyncExternalStore } from 'react'
import { isOnline, subscribeConnectivity } from '@/lib/connectivity'

/** 온라인/오프라인 상태 구독 — 서버에 실제로 닿는지까지 확인한 값 */
export function useOnlineStatus() {
  return useSyncExternalStore(subscribeConnectivity, isOnline, () => true)
}
