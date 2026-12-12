/**
 * 실제로 서버에 닿는지로 판단하는 연결 상태.
 * navigator.onLine 은 VPN·네트워크 전환 뒤에 연결돼 있어도 false 로 남는 경우가 있어
 * 그 값만 믿지 않는다 — false 면 서버에 한 번 물어보고, 그것도 실패해야 오프라인으로 본다.
 */
const PROBE_URL = '/api/app/version'
const PROBE_TIMEOUT_MS = 5_000
/** 오프라인으로 본 동안 다시 물어보는 간격 — 'online' 이벤트가 안 오는 기기에서도 풀리게 */
const RETRY_MS = 15_000

let offline = false
let probing = false
let retryTimer: number | undefined
const listeners = new Set<() => void>()

const deviceSaysOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false

function setOffline(next: boolean) {
  window.clearTimeout(retryTimer)
  if (next && listeners.size > 0) retryTimer = window.setTimeout(() => void check(), RETRY_MS)
  if (offline === next) return
  offline = next
  listeners.forEach((notify) => notify())
}

async function check() {
  if (!deviceSaysOffline()) return setOffline(false)
  if (probing) return
  probing = true
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS)
  try {
    // 상태 코드는 상관없다 — 응답이 왔다는 것 자체가 연결된 것
    await fetch(PROBE_URL, { cache: 'no-store', signal: controller.signal })
    setOffline(false)
  } catch {
    setOffline(deviceSaysOffline())
  } finally {
    window.clearTimeout(timer)
    probing = false
  }
}

/** 요청에 응답이 왔을 때 — 기기가 뭐라 하든 연결된 것 */
export function reportReachable() {
  if (offline) setOffline(false)
}

const onDeviceChange = () => void check()

export function subscribeConnectivity(notify: () => void) {
  if (listeners.size === 0) {
    window.addEventListener('online', onDeviceChange)
    window.addEventListener('offline', onDeviceChange)
  }
  listeners.add(notify)
  void check()
  return () => {
    listeners.delete(notify)
    if (listeners.size > 0) return
    window.removeEventListener('online', onDeviceChange)
    window.removeEventListener('offline', onDeviceChange)
    window.clearTimeout(retryTimer)
  }
}

export const isOnline = () => !offline
