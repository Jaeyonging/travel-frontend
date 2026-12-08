import { useLocation, useNavigate } from 'react-router-dom'
import Icon from '@/components/icon'
import { STAGE_INDEX, useAnalysisJobs } from '../analysisJobs'
import { ANALYSIS_STEPS } from '../hooks/useSnsAnalysis'
import { ROUTES } from '@/app/routes'

/**
 * 어느 화면에서든 보이는 작은 분석 상태 칩.
 * 진행 중엔 단계를, 끝나면 "추출 완료"를 보여주고 누르면 결과로 갑니다.
 */
export default function AnalysisBanner() {
  const { jobs, acknowledge } = useAnalysisJobs()
  const { pathname, state } = useLocation() as { pathname: string; state?: { url?: string } }
  const navigate = useNavigate()

  const list = Object.values(jobs)
  // 결과 화면을 이미 보고 있는 작업은 숨김
  const onResultFor = (url: string) => pathname === ROUTES.extractResult && state?.url === url
  const done = list.find((j) => (j.result || j.doneCount !== undefined) && !j.seen && !onResultFor(j.url))
  const running = list.find((j) => j.jobId && !j.result && !j.error && !onResultFor(j.url))
  const job = done ?? running
  if (!job) return null

  const open = () => {
    acknowledge(job.url)
    navigate(ROUTES.extractResult, { state: { url: job.url } })
  }

  const finished = Boolean(job.result) || job.doneCount !== undefined
  const count = job.result?.places.length ?? job.doneCount ?? 0
  const stageLabel = ANALYSIS_STEPS[Math.min(STAGE_INDEX[job.stage], ANALYSIS_STEPS.length - 1)]

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[62px] z-40 flex justify-center px-4 tablet:left-[var(--rail-w)]">
      <div
        role="status"
        className="pointer-events-auto flex max-w-[440px] items-center gap-2 rounded-full bg-brand-600 py-2 pl-3 pr-1.5 text-white shadow-[0_8px_22px_-10px_rgba(20,21,23,.5)] animate-fade-up"
      >
        {finished ? (
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/20 text-white">
            <Icon name="check" size={13} strokeWidth={3} />
          </span>
        ) : (
          <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-paper/30 border-t-paper" />
        )}
        <button type="button" onClick={open} className="pressable min-w-0 text-left">
          <span className="block truncate text-[12.5px] font-bold">
            {finished ? (count ? `장소 추출 완료 · ${count}곳` : '분석이 끝났어요') : '링크 분석 중'}
          </span>
          <span className="block truncate text-[10.5px] text-paper/60">
            {finished ? '눌러서 결과 보기' : stageLabel}
          </span>
        </button>
        {finished ? (
          <button
            type="button"
            onClick={() => acknowledge(job.url)}
            aria-label="닫기"
            className="pressable-sm ml-1 grid h-7 w-7 shrink-0 place-items-center rounded-full text-paper/60 hover:bg-paper/10"
          >
            <Icon name="close" size={14} strokeWidth={2.4} />
          </button>
        ) : (
          <span className="ml-1 pr-2 text-[11px] font-semibold text-paper/70">보기</span>
        )}
      </div>
    </div>
  )
}
