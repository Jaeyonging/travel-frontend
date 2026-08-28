import { useRef, useState } from 'react'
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
  const inputRef = useRef<HTMLInputElement>(null)

  /*
   * 클립보드 읽기(navigator.clipboard.readText)는 되는 곳이 생각보다 적습니다.
   * 안드로이드 WebView에는 읽기 권한 자체가 없고, 브라우저도 거부할 수 있습니다.
   * 그럴 때는 조용히 실패하지 말고 입력창을 열어 줘서 길게 눌러 붙여넣게 안내합니다.
   */
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard?.readText()
      if (text?.trim()) {
        setUrl(text.trim())
        return
      }
    } catch {
      /* 권한 없음 또는 지원하지 않는 환경 */
    }
    const fallback = onPasteFallback()
    if (fallback) {
      setUrl(fallback)
      onToast('예시 링크를 넣었어요')
      return
    }
    inputRef.current?.focus()
    inputRef.current?.select()
    onToast('입력창을 길게 눌러 붙여넣어 주세요')
  }

  return (
    <section className="pb-6">
      {/* 풀블리드 실사진 표지 — 사진이 아주 천천히 밀려 들어옵니다 */}
      <div className="relative overflow-hidden">
        {cover ? (
          <Photo
            seed={cover.id} src={cover.image} width={800} alt={cover.name} kind={sceneOfPlace(cover)}
            className="h-[330px] w-full [&_img]:animate-ken-burns [&_svg]:animate-ken-burns"
          />
        ) : (
          <Photo seed="hero" kind="mountain" mood="day" className="h-[330px] w-full [&_svg]:animate-ken-burns" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/25 to-ink-900/5" />

        {/* 지형도 등고선 — 사진 위에 아주 옅게 겹쳐 여행 지도 느낌을 냅니다 */}
        <div aria-hidden className="topo pointer-events-none absolute inset-0 opacity-[0.35] mix-blend-overlay" />

        {/* 표지를 가로지르는 여정선 — 핀에서 핀으로 이어집니다 */}
        <svg
          aria-hidden
          viewBox="0 0 390 330"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d="M-10 118 C 70 74, 132 158, 208 116 S 340 66, 400 104"
            fill="none"
            stroke="rgba(255,255,255,.72)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="5 9"
            className="animate-dash-flow"
          />
          {/* 여정의 끝 — 도착 핀 */}
          <g className="animate-pin-drop" style={{ animationDelay: '.35s' }}>
            <circle cx="332" cy="76" r="9" fill="rgba(255,255,255,.28)" />
            <circle cx="332" cy="76" r="4.5" fill="#e3bd7f" />
          </g>
        </svg>

        <span className="absolute left-5 top-4 inline-flex animate-pin-drop items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white ring-1 ring-inset ring-white/25 backdrop-blur">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ripple rounded-full bg-amber-300" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-300" />
          </span>
          강원도 18개 시군
        </span>

        <div className="absolute inset-x-0 bottom-0 px-5 pb-16">
          <h1 className="text-[31px] font-extrabold leading-[1.16] tracking-[-0.022em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.35)] min-[380px]:text-[34px]">
            영상 속 강원도를
            <br />
            일정으로.
          </h1>
          <p className="mt-2.5 max-w-[30ch] text-[13.5px] leading-relaxed text-white/85">
            유튜브나 블로그 링크 하나면 그 안의 장소를 찾아 담고, 실제 이동 시간으로 일정까지 짜 드려요.
          </p>
        </div>
        {cover && (
          <p className="absolute right-4 top-4 text-[10px] font-semibold text-white/55">{cover.name} · 한국관광공사</p>
        )}
      </div>

      <div className="relative -mt-10 px-5">
        <div className="rounded-[20px] bg-white p-2 shadow-[0_20px_44px_-18px_rgba(47,42,28,.5)] ring-1 ring-ink-900/5">
          <div className="flex items-center gap-2 px-2">
            <Icon name="link" size={20} className="shrink-0 text-brand-500" />
            <input
              ref={inputRef}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onAnalyze(url)}
              placeholder="유튜브, 블로그 링크 붙여넣기"
              aria-label="분석할 링크"
              className="h-12 w-full bg-transparent text-[16px] text-ink-900 outline-none placeholder:text-[15px] placeholder:text-ink-300"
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
              className="pressable flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-700 shadow-[0_1px_2px_rgba(60,52,34,.06)] ring-1 ring-inset ring-ink-200"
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
