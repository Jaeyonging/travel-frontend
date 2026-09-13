import { useCallback, useEffect } from 'react'
import { STAGE_INDEX, jobErrorToApiError, useAnalysisJobs } from '../analysisJobs'

/** 서버가 알려주는 실제 진행 단계와 1:1 */
export const ANALYSIS_STEPS = [
  '콘텐츠 정보와 자막 읽는 중',
  '장소 이름 찾는 중',
  '관광공사 데이터로 확인하는 중',
  '주소와 좌표 채우는 중',
]

/** 한 URL의 분석 상태 — 실제 작업은 AnalysisJobsProvider가 백그라운드에서 돌립니다 */
export function useSnsAnalysis(url: string, note?: string) {
  const { jobs, start, retry: retryJob, acknowledge } = useAnalysisJobs()
  const job = url ? jobs[url] : undefined

  useEffect(() => {
    if (url) start(url, note)
  }, [url, note, start])
  useEffect(() => {
    if (url && job?.result && !job.seen) acknowledge(url)
  }, [url, job?.result, job?.seen, acknowledge])

  const retry = useCallback(() => retryJob(url), [retryJob, url])
  const data = job?.result ?? null
  const error = job?.error ? jobErrorToApiError(job.error) : null

  return {
    data,
    error,
    isLoading: Boolean(url) && !data && !error,
    isError: !data && Boolean(error),
    steps: ANALYSIS_STEPS,
    step: job ? STAGE_INDEX[job.stage] : 0,
    retry,
    fromCache: false,
  }
}
