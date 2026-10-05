import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useToast } from '@/components/feedback'
import { api } from '@/lib/api'
import { ApiError, kindFromStatus, toApiError } from '@/lib/api/errors'
import { useStore } from '@/store'
import { useAuth } from '@/features/auth'
import { ROUTES } from '@/app/routes'
import { currentPushToken, pushCapable } from '@/lib/push'
import { usePushPrimer } from '@/features/push/PushPrimer'
import type { SnsAnalysisResult } from '@/types'

export type AnalysisStage = 'fetch' | 'extract' | 'verify' | 'geocode' | 'done'
export const STAGE_INDEX: Record<AnalysisStage, number> = { fetch: 0, extract: 1, verify: 2, geocode: 3, done: 4 }

export interface AnalysisJob {
  url: string
  /** 링크와 함께 보낸 메모 (다시 시도할 때도 같이 보낸다) */
  note?: string
  jobId?: string
  stage: AnalysisStage
  result?: SnsAnalysisResult
  error?: { status: number; message: string; code?: string }
  startedAt: number
  /** 결과를 사용자가 확인했는지 (떠 있는 완료 칩 표시 여부) */
  seen?: boolean
  /** 새로고침 뒤 복원된 완료 작업의 장소 수 (결과 본문은 서버 캐시에서 다시 받음) */
  doneCount?: number
}

interface AnalysisJobsValue {
  jobs: Record<string, AnalysisJob>
  /** 분석 시작 (이미 진행 중이거나 결과가 있으면 그대로 둠 — 새 메모를 붙이면 다시 분석) */
  start: (url: string, note?: string) => void
  /** 실패한 분석을 처음부터 다시 */
  retry: (url: string) => void
  /** 결과를 봤음으로 표시 (완료 칩 닫기) */
  acknowledge: (url: string) => void
}

const Ctx = createContext<AnalysisJobsValue | null>(null)
const STORAGE_KEY = 'gp:analysis-jobs'
const POLL_MS = 900
const MAX_WAIT_MS = 4 * 60 * 1000

/** 새로고침해도 진행 중인 작업을 이어서 폴링할 수 있게 url → jobId만 저장 */
function loadPersisted(): Record<string, AnalysisJob> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const saved = JSON.parse(raw) as Record<string, { jobId?: string; startedAt: number; done?: boolean; count?: number }>
    const out: Record<string, AnalysisJob> = {}
    for (const [url, j] of Object.entries(saved)) {
      if (Date.now() - j.startedAt > 24 * 60 * 60 * 1000) continue
      if (j.done) out[url] = { url, stage: 'done', doneCount: j.count ?? 0, seen: false, startedAt: j.startedAt }
      else if (j.jobId && Date.now() - j.startedAt < 10 * 60 * 1000) out[url] = { url, jobId: j.jobId, stage: 'fetch', startedAt: j.startedAt }
    }
    return out
  } catch {
    return {}
  }
}
function persist(jobs: Record<string, AnalysisJob>) {
  try {
    // 진행 중인 작업은 jobId를, 끝났지만 아직 안 본 작업은 장소 수만 저장 (새로고침해도 칩이 남도록)
    const entries = Object.values(jobs)
      .filter((j) => (j.jobId && !j.result && !j.error) || ((j.result || j.doneCount !== undefined) && !j.seen))
      .map((j) => [j.url, j.result || j.doneCount !== undefined
        ? { done: true, count: j.result ? j.result.places.length : j.doneCount, startedAt: j.startedAt }
        : { jobId: j.jobId, startedAt: j.startedAt }])
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)))
  } catch {
    /* 저장 실패는 무시 */
  }
}

/**
 * 링크 분석을 화면과 무관하게 백그라운드에서 돌립니다.
 * 로딩 화면을 떠나 다른 화면을 둘러봐도 계속 진행되고, 끝나면 알림과 토스트로 알려줍니다.
 */
export function AnalysisJobsProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<Record<string, AnalysisJob>>(loadPersisted)
  const { addPlaces, addSnsContent, addNotification, refreshNotifications } = useStore()
  const { token } = useAuth()
  const tokenRef = useRef(token)
  tokenRef.current = token
  const toast = useToast()
  const { ensurePushPermission } = usePushPrimer()
  const polling = useRef(false)

  const complete = useCallback(
    (url: string, result: SnsAnalysisResult, notify: boolean) => {
      addPlaces(result.places)
      addSnsContent(result.content)
      setJobs((prev) => ({ ...prev, [url]: { ...(prev[url] ?? { url, startedAt: Date.now() }), stage: 'done', result, doneCount: result.places.length, error: undefined, seen: !notify } }))
      if (notify) {
        const count = result.places.length
        const title = result.content.title.length > 40 ? `${result.content.title.slice(0, 40)}…` : result.content.title
        if (tokenRef.current) void refreshNotifications(tokenRef.current) // 서버가 계정 알림을 이미 남겼다
        else addNotification({
          id: `local-${Date.now().toString(36)}`,
          type: 'analysis',
          title: count ? `장소 추출이 끝났어요 (${count}곳)` : '장소 추출이 끝났어요',
          body: count ? `${title}에서 강원도 장소 ${count}곳을 찾았어요. 눌러서 확인하세요.` : `${title}에서는 강원도 장소를 찾지 못했어요.`,
          createdAt: new Date().toISOString(),
          read: false,
          to: ROUTES.extractResult,
          snsUrl: url,
        })
        toast(count ? `장소 ${count}곳을 찾았어요. 알림에서 확인하세요` : '분석이 끝났어요. 알림에서 확인하세요', 'success')
      }
    },
    [addPlaces, addSnsContent, addNotification, refreshNotifications, toast],
  )

  const start = useCallback(
    (url: string, note?: string) => {
      if (!url) return
      const memo = note?.trim() || undefined
      setJobs((prev) => {
        const cur = prev[url]
        // 같은 링크·같은 메모로 이미 진행 중이거나 끝났으면 그대로. 메모가 새로 붙었으면 다시 분석
        if (cur && (cur.note ?? undefined) === memo && (cur.result || (!cur.error && cur.jobId))) return prev
        if (!memo && cur && (cur.result || (!cur.error && cur.jobId))) return prev
        return { ...prev, [url]: { url, note: memo, stage: 'fetch', startedAt: Date.now() } }
      })
      // 앱 안이면 알림을 어디에 쓰는지 먼저 보여주고(처음 한 번) 권한을 물은 뒤 기기 토큰을 같이 보낸다 — 분석이 끝나면 앱을 닫아도 푸시가 온다
      const withPush = pushCapable()
        ? ensurePushPermission('analysis').then(() => currentPushToken()).catch(() => null)
        : Promise.resolve<string | null>(null)
      void withPush
        .then((pushToken) => api.startSnsAnalysis(url, tokenRef.current, memo, pushToken))
        .then((r) => {
          if (r.result) return complete(url, r.result, false) // 이미 분석된 링크는 즉시
          setJobs((prev) => ({ ...prev, [url]: { ...prev[url], url, jobId: r.jobId, stage: (r.stage as AnalysisStage) || 'fetch', startedAt: prev[url]?.startedAt ?? Date.now() } }))
        })
        .catch((e) => {
          const err = toApiError(e)
          setJobs((prev) => ({ ...prev, [url]: { ...(prev[url] ?? { url, startedAt: Date.now() }), stage: 'fetch', error: { status: err.status ?? 0, message: err.serverMessage ?? err.message, code: err.code } } }))
        })
    },
    [complete, ensurePushPermission],
  )

  const retry = useCallback(
    (url: string) => {
      const note = jobs[url]?.note
      setJobs((prev) => {
        const next = { ...prev }
        delete next[url]
        return next
      })
      window.setTimeout(() => start(url, note), 0)
    },
    [start, jobs],
  )

  // 진행 중인 작업 폴링 — 화면이 어디든 계속 돈다
  useEffect(() => {
    persist(jobs)
    const running = Object.values(jobs).filter((j) => j.jobId && !j.result && !j.error)
    if (!running.length) return
    const timer = window.setInterval(async () => {
      if (polling.current) return
      polling.current = true
      try {
        for (const job of running) {
          if (Date.now() - job.startedAt > MAX_WAIT_MS) {
            setJobs((prev) => ({ ...prev, [job.url]: { ...prev[job.url], error: { status: 408, message: '분석이 너무 오래 걸려요. 잠시 후 다시 시도해 주세요.' } } }))
            continue
          }
          try {
            const s = await api.getSnsAnalysisJob(job.jobId!)
            if (s.result) complete(job.url, s.result, true)
            else if (s.error) setJobs((prev) => ({ ...prev, [job.url]: { ...prev[job.url], error: s.error } }))
            else if (s.stage !== job.stage) setJobs((prev) => ({ ...prev, [job.url]: { ...prev[job.url], stage: s.stage as AnalysisStage } }))
          } catch (e) {
            const err = toApiError(e)
            if (err.status === 404) setJobs((prev) => ({ ...prev, [job.url]: { ...prev[job.url], error: { status: 404, message: '분석 작업이 만료됐어요. 다시 시도해 주세요.' } } }))
            // 네트워크 일시 오류는 다음 폴링에서 재시도
          }
        }
      } finally {
        polling.current = false
      }
    }, POLL_MS)
    return () => window.clearInterval(timer)
  }, [jobs, complete])

  const acknowledge = useCallback((url: string) => {
    setJobs((prev) => (prev[url] && !prev[url].seen ? { ...prev, [url]: { ...prev[url], seen: true } } : prev))
  }, [])

  const value = useMemo(() => ({ jobs, start, retry, acknowledge }), [jobs, start, retry, acknowledge])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAnalysisJobs() {
  const v = useContext(Ctx)
  if (!v) throw new Error('AnalysisJobsProvider 안에서만 쓸 수 있어요')
  return v
}

/** 작업 오류를 화면 공통 에러 형식으로 */
export function jobErrorToApiError(error: { status: number; message: string; code?: string }) {
  return new ApiError(error.status ? kindFromStatus(error.status) : 'network', error.message, {
    status: error.status,
    serverMessage: error.message,
    code: error.code,
  })
}
