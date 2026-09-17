import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import Icon from '@/components/icon'
import { cn } from '@/lib/cn'
import { formatClock, formatViews } from '@/lib/format'
import type { SnsContent } from '@/types'
import SnsThumbnail from './SnsThumbnail'

export interface YoutubePlayerHandle {
  /** 해당 초부터 재생 (없으면 이어서/처음부터). 재생할 수 없는 영상이면 유튜브를 연다 */
  play: (sec?: number) => void
  /** 화면 위에 고정된 플레이어의 아래쪽 위치 (px) — 누른 장소가 플레이어에 가리는지 볼 때 */
  coveredBottom: () => number
}

export interface YoutubePlayerProps {
  content: SnsContent
  /** 재생 위치(초)가 바뀔 때. 닫으면 null */
  onTime?: (sec: number | null) => void
  /** 지금 영상에 나오는 장소 */
  nowPlaying?: { sec: number; name: string } | null
  /** 등장 시각이 있는 장소 수 (안내 문구용) */
  timedCount?: number
}

type Mode = 'idle' | 'active' | 'blocked'
const EMBED_ORIGIN = 'https://www.youtube-nocookie.com'

export function videoIdOf(content: SnsContent): string | null {
  try {
    const v = new URL(content.url).searchParams.get('v')
    if (v) return v
  } catch {
    /* 주소가 이상하면 id에서 */
  }
  return content.id.startsWith('sns-') && !content.id.startsWith('sns-w-') ? content.id.slice(4) : null
}

/** 유튜브 시각 링크 (앱 밖에서 열 때) */
export function youtubeAt(content: SnsContent, sec?: number) {
  const url = new URL(content.url)
  if (sec != null) url.searchParams.set('t', `${sec}s`)
  return url.toString()
}

/**
 * 분석 결과 상단의 유튜브 플레이어.
 * - 처음엔 썸네일만 (플레이어는 무거워서 누를 때 불러온다)
 * - 재생을 시작하면 상단바 아래에 붙어 목록을 내려도 보인다. 작게 접거나 닫을 수 있다
 * - 장소의 시각을 누르면 다시 불러오지 않고 그 시각으로 옮긴다 (IFrame API postMessage)
 * - 외부 재생이 막힌 영상은 유튜브 앱/사이트로 연다
 * 이 컴포넌트는 고정 영역과 정보 영역을 나란히 돌려주므로, 페이지 최상위 바로 아래에 둬야 끝까지 붙어 있다.
 */
const YoutubePlayer = forwardRef<YoutubePlayerHandle, YoutubePlayerProps>(function YoutubePlayer(
  { content, onTime, nowPlaying, timedCount = 0 },
  ref,
) {
  const videoId = videoIdOf(content)
  const [mode, setMode] = useState<Mode>('idle')
  const [compact, setCompact] = useState(false)
  // iframe 주소의 시작 시각 — 플레이어가 명령을 못 받는 동안엔 주소를 바꿔 다시 불러온다
  const [start, setStart] = useState(0)
  const [loadKey, setLoadKey] = useState(0)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)
  const readyRef = useRef(false)
  const pendingRef = useRef<number | null>(null)
  const lastSecRef = useRef<number | null>(null)
  const onTimeRef = useRef(onTime)
  onTimeRef.current = onTime

  const post = useCallback((func: string, args: unknown[] = []) => {
    frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), EMBED_ORIGIN)
  }, [])

  // 플레이어가 보내는 준비·재생 위치·오류
  useEffect(() => {
    if (mode !== 'active') return
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== EMBED_ORIGIN || e.source !== frameRef.current?.contentWindow) return
      let data: { event?: string; info?: unknown }
      try {
        data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data
      } catch {
        return
      }
      if (data.event === 'onReady') {
        readyRef.current = true
        if (pendingRef.current != null) {
          post('seekTo', [pendingRef.current, true])
          post('playVideo')
          pendingRef.current = null
        }
      } else if (data.event === 'onError') {
        // 101·150·153 등: 소유자가 외부 재생을 막았거나 재생할 수 없는 영상
        setMode('blocked')
        onTimeRef.current?.(null)
      } else if (data.event === 'infoDelivery') {
        const t = (data.info as { currentTime?: number } | undefined)?.currentTime
        if (typeof t === 'number') {
          const sec = Math.floor(t)
          if (sec !== lastSecRef.current) {
            lastSecRef.current = sec
            onTimeRef.current?.(sec)
          }
        }
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [mode, post])

  const handleLoad = () => {
    readyRef.current = false
    // 이벤트를 보내 달라고 등록해야 onReady·재생 위치가 온다
    frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), EMBED_ORIGIN)
  }

  const play = useCallback(
    (sec?: number) => {
      if (!videoId || mode === 'blocked') {
        window.open(youtubeAt(content, sec), '_blank', 'noopener')
        return
      }
      if (mode === 'idle') {
        readyRef.current = false
        pendingRef.current = null
        setStart(sec ?? 0)
        setMode('active')
        return
      }
      if (sec == null) {
        post('playVideo')
        return
      }
      if (readyRef.current) {
        post('seekTo', [sec, true])
        post('playVideo')
        lastSecRef.current = sec
        onTimeRef.current?.(sec)
      } else {
        // 아직 준비 전 — 준비되면 옮기고, 명령이 안 먹는 환경을 위해 주소도 바꿔 둔다
        pendingRef.current = sec
        setStart(sec)
        setLoadKey((k) => k + 1)
      }
    },
    [content, mode, post, videoId],
  )

  useImperativeHandle(
    ref,
    () => ({
      play,
      coveredBottom: () => (mode === 'active' ? (stickyRef.current?.getBoundingClientRect().bottom ?? 0) : 0),
    }),
    [play, mode],
  )

  const close = () => {
    setMode('idle')
    setCompact(false)
    lastSecRef.current = null
    onTime?.(null)
  }

  const src = videoId
    ? `${EMBED_ORIGIN}/embed/${videoId}?${new URLSearchParams({
        autoplay: '1',
        playsinline: '1',
        rel: '0',
        enablejsapi: '1',
        start: String(start),
        origin: window.location.origin,
      })}`
    : ''

  const meta = (
    <p className="mt-0.5 text-[11.5px] text-ink-500">
      {content.channel}
      {content.views > 0 && ` · 조회 ${formatViews(content.views)}`}
    </p>
  )

  return (
    <>
      {/* 고정 영역: 재생 중엔 상단바(h-14) 아래에 붙는다 */}
      <div
        ref={stickyRef}
        className={cn('px-4 pt-3', mode === 'active' && 'sticky top-14 z-20 bg-paper pb-2 shadow-[0_1px_0_rgba(20,21,23,0.06)]')}
      >
        {mode === 'active' ? (
          <div className={cn('sheet', compact && 'flex items-center gap-3 p-2')}>
            <div className={cn('relative aspect-video shrink-0 overflow-hidden bg-ink-900', compact ? 'w-[132px] rounded-lg' : 'w-full')}>
              <iframe
                key={loadKey}
                ref={frameRef}
                src={src}
                title={content.title}
                onLoad={handleLoad}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="absolute inset-0 h-full w-full"
              />
            </div>
            <div className={cn('flex min-w-0 items-center gap-1', compact ? 'flex-1 self-stretch' : 'px-3 py-2')}>
              <p className={cn('min-w-0 flex-1 text-[12px] leading-snug text-ink-500', compact ? 'line-clamp-2' : 'line-clamp-1')}>
                {nowPlaying ? (
                  <>
                    <span className="font-bold text-brand-600">{formatClock(nowPlaying.sec)}</span>{' '}
                    <span className="font-semibold text-ink-900">{nowPlaying.name}</span>
                  </>
                ) : (
                  content.title
                )}
              </p>
              <button
                type="button"
                onClick={() => setCompact((v) => !v)}
                className="pressable-sm grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-500 active:bg-ink-50"
                aria-label={compact ? '영상 크게 보기' : '영상 작게 보기'}
              >
                <Icon name={compact ? 'chevron-right' : 'chevron-left'} size={18} strokeWidth={2.2} className="rotate-90" />
              </button>
              <button
                type="button"
                onClick={close}
                className="pressable-sm grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-500 active:bg-ink-50"
                aria-label="영상 닫기"
              >
                <Icon name="close" size={18} strokeWidth={2.2} />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => play()}
            className="pressable group relative block w-full overflow-hidden rounded-2xl text-left"
            aria-label={mode === 'blocked' ? '유튜브에서 영상 보기' : '영상 재생'}
          >
            <SnsThumbnail content={content} labelStyle="none" width={800} className="aspect-video w-full" />
            <span className="absolute inset-0 bg-ink-900/20 transition-colors group-active:bg-ink-900/30" />
            <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13.5px] font-bold text-ink-900 shadow-lg">
              <Icon name="play" size={16} strokeWidth={2.4} className="text-brand-500" />
              {mode === 'blocked' ? '유튜브에서 보기' : '여기서 영상 보기'}
            </span>
          </button>
        )}
      </div>

      {/* 정보 영역: 스크롤과 함께 올라간다 */}
      <div className="px-5 pb-4 pt-3">
        <p className="line-clamp-2 text-[14.5px] font-bold leading-snug">{content.title}</p>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">{meta}</div>
          <a
            href={youtubeAt(content)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex shrink-0 items-center gap-0.5 text-[11.5px] font-bold text-brand-600"
          >
            유튜브 앱
            <Icon name="chevron-right" size={13} strokeWidth={2.4} />
          </a>
        </div>
        {mode === 'blocked' ? (
          <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-amber-700">
            <Icon name="alert" size={13} className="mt-0.5 shrink-0 text-amber-600" />
            영상 주인이 다른 곳에서 재생하는 걸 막아 두었어요. 시각을 누르면 유튜브에서 그 장면부터 열어요.
          </p>
        ) : (
          timedCount > 0 && (
            <p className="mt-2 text-[12px] leading-relaxed text-ink-500">
              아래 장소의 <span className="font-bold text-brand-600">▶ 시각</span>을 누르면 그 장면부터 바로 볼 수 있어요.
            </p>
          )
        )}
      </div>
    </>
  )
})

export default YoutubePlayer
