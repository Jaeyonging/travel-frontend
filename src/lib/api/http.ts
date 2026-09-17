import { ApiError, kindFromStatus, toApiError } from './errors'

const DEFAULT_TIMEOUT_MS = 15_000

export interface RequestOptions extends RequestInit {
  timeoutMs?: number
}

/**
 * 실제 백엔드가 붙으면 이 파일만 사용하도록 전환합니다.
 * 상태 코드를 ApiError로 정규화해 화면에서 일관되게 처리할 수 있게 합니다.
 */
export async function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal, ...init } = options

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError('offline', '인터넷 연결이 끊겼습니다.')
  }

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true })

  try {
    const res = await fetch(url, { ...init, signal: controller.signal })
    if (!res.ok) {
      // 서버는 항상 { error: '사람이 읽을 수 있는 이유' }를 보낸다 — 화면에 그대로 보여준다
      let serverMessage: string | undefined
      let code: string | undefined
      try {
        const body = (await res.json()) as { error?: unknown; code?: unknown }
        if (typeof body?.error === 'string' && body.error.trim()) serverMessage = body.error.trim()
        if (typeof body?.code === 'string') code = body.code
      } catch {
        /* 본문이 JSON이 아니면 상태코드 문구로 */
      }
      throw new ApiError(kindFromStatus(res.status), serverMessage ?? `요청 실패 (${res.status})`, {
        status: res.status,
        serverMessage,
        code,
      })
    }
    if (res.status === 204) return undefined as T
    return (await res.json()) as T
  } catch (error) {
    throw toApiError(error)
  } finally {
    window.clearTimeout(timer)
  }
}
