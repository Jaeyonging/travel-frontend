import { useEffect, useMemo, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/features/auth'
import { useAnalysisJobs } from '../analysisJobs'
import type { SnsQuota } from '@/types'

/**
 * 오늘 남은 링크 분석 횟수. 로그인 상태가 바뀌거나 분석이 시작·끝날 때마다 다시 받는다.
 * 못 받아오면 null (횟수 표시만 숨기고 분석은 서버가 판단)
 */
export function useSnsQuota() {
  const { token } = useAuth()
  const { jobs } = useAnalysisJobs()
  const [quota, setQuota] = useState<SnsQuota | null>(null)
  // 작업이 새로 생기거나(시작) 끝나면(결과·오류) 값이 바뀌는 열쇠
  const jobsKey = useMemo(
    () => Object.values(jobs).map((j) => `${j.url}:${j.jobId ?? ''}:${j.result ? 1 : 0}:${j.error ? 1 : 0}`).join('|'),
    [jobs],
  )

  useEffect(() => {
    let alive = true
    api
      .getSnsQuota(token)
      .then((q) => alive && setQuota(q))
      .catch(() => alive && setQuota(null))
    return () => {
      alive = false
    }
  }, [token, jobsKey])

  return quota
}
