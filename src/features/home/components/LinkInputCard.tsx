import { useState } from 'react'
import Icon from '@/components/icon'
import Photo from '@/components/photo'
import { Button } from '@/components/ui'
import { sceneOfPlace } from '@/lib/scene'
import type { Place, SnsContent } from '@/types'

export interface LinkInputCardProps {
  /** 표지 사진으로 쓸 대표 명소 (없으면 일러스트) */
  cover?: Place
  samples: SnsContent[]
  onAnalyze: (url: string) => void
  onPasteFallback: () => string
  onToast: (message: string) => void
}

/** 홈 최상단 — SNS 링크 입력 히어로 */
export default function LinkInputCard({
  cover,
  samples,
  onAnalyze,
  onPasteFallback,
  onToast,
}: LinkInputCardProps) {
  const [url, setUrl] = useState('')

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        setUrl(text)
        return
      }
    } catch {
      /* 클립보드 권한 없음 — 예시 링크로 대체 */
    }
    const fallback = onPasteFallback()
    setUrl(fallback)
    onToast(fallback ? '예시 링크를 넣었어요' : '클립보드를 읽지 못했어요. 링크를 직접 붙여넣어 주세요')
  }

  return (
    <section className="pb-6">
      {/* 풀블리드 실사진 표지 */}
      <div className="relative">
        {cover ? (
          <Photo seed={cover.id} src={cover.image} width={800} alt={cover.name} kind={sceneOfPlace(cover)} className="h-[300px] w-full" />
        ) : (
          <Photo seed="hero" kind="mountain" mood="day" className="h-[300px] w-full" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-ink-900/20 to-ink-900/10" />
        <div className="absolute inset-x-0 bottom-0 px-5 pb-16">
          <h1 className="text-[30px] font-extrabold leading-[1.18] tracking-[-0.02em] text-paper min-[380px]:text-[33px]">
            영상 속 강원도를
            <br />
            일정으로.
          </h1>
          <p className="mt-2.5 max-w-[30ch] text-[13.5px] leading-relaxed text-paper/80">
            유튜브나 블로그 링크 하나면 그 안의 장소를 찾아 담고, 실제 이동 시간으로 일정까지 짜 드려요.
          </p>
        </div>
        {cover && (
          <p className="absolute right-4 top-3 text-[10px] font-semibold text-paper/60">{cover.name} · 한국관광공사</p>
        )}
      </div>

      <div className="relative -mt-10 px-5">
        <div className="rounded-[18px] bg-white p-2 shadow-[0_14px_36px_-16px_rgba(27,31,26,.4)] ring-1 ring-ink-900/5">
          <div className="flex items-center gap-2 px-2">
            <Icon name="link" size={20} className="shrink-0 text-brand-500" />
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onAnalyze(url)}
              placeholder="유튜브, 블로그 링크 붙여넣기"
              aria-label="분석할 링크"
              className="h-12 w-full bg-transparent text-[15px] text-ink-900 outline-none placeholder:text-ink-300"
            />
            {url ? (
              <button
                type="button"
                onClick={() => setUrl('')}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink-50 text-ink-500"
                aria-label="지우기"
              >
                <Icon name="close" size={14} strokeWidth={2.4} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePaste}
                className="pressable shrink-0 rounded-[10px] bg-ink-50 px-3 py-2 text-[13px] font-bold text-ink-700"
              >
                붙여넣기
              </button>
            )}
          </div>

          <Button size="lg" full className="mt-2" onClick={() => onAnalyze(url)}>
            <Icon name="sparkle" size={18} strokeWidth={2.2} />
            영상 속 여행지 찾기
          </Button>
        </div>

        <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto">
          {samples.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onAnalyze(sample.url)}
              className="pressable flex shrink-0 items-center gap-1.5 rounded-[10px] bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-700 ring-1 ring-inset ring-ink-200"
            >
              <Icon name={sample.platform === 'youtube' ? 'play' : sample.platform === 'web' ? 'link' : 'instagram'} size={12} />
              {sample.title.slice(0, 12)}…
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
