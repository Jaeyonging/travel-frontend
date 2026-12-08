import { memo, useEffect, useMemo, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { thumb, type ThumbWidth } from '@/lib/thumb'
import { DAYTIME_MOODS, MOODS, type Mood } from './moods'
import { createRandom, pick } from './random'
import { renderScene } from './scenes'
import type { SceneContext, SceneKind } from './types'

const VIEW_W = 320
const VIEW_H = 200

export interface PhotoProps {
  /** 같은 seed는 항상 같은 그림 */
  seed: string
  /** 실제 사진 URL(관광공사 firstimage). URL이 아니거나 로드 실패면 일러스트로 폴백 */
  src?: string | null
  /** 서버 리사이즈 폭 (기본 480) — 작은 썸네일은 160/320으로 */
  width?: ThumbWidth
  /** 실사진 대체 텍스트 (장소명). 장식용이면 생략 */
  alt?: string
  kind?: SceneKind
  mood?: Mood
  className?: string
  children?: ReactNode
}

/**
 * 관광공사(공공데이터) 실사진을 우선 보여주고,
 * 사진이 없는 장소는 일러스트 풍경으로 폴백합니다.
 * 씬 구현은 scenes.tsx, 색은 moods.ts로 분리되어 있습니다.
 */
function Photo({ seed, src, width = 480, alt = '', kind = 'beach', mood, className, children }: PhotoProps) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])

  const photoUrl = !failed ? thumb(src, width) : null
  // 일러스트는 실사진이 없거나 못 받았을 때만 만든다. 예전엔 사진 뒤에 늘 깔아서
  // 사진 한 장마다 SVG 도형 수십 개가 붙었고, 목록 화면 DOM 의 3분의 2가 보이지도 않는 그림이었다
  const scene = useMemo(() => (photoUrl ? null : buildScene(seed, kind, mood)), [photoUrl, seed, kind, mood])

  return (
    <div className={cn('relative overflow-hidden bg-ink-100', className)}>
      {scene && (
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {scene}
        </svg>
      )}
      {photoUrl && (
        <img
          src={photoUrl}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {children}
    </div>
  )
}

export default memo(Photo)

function buildScene(seed: string, kind: SceneKind, forcedMood?: Mood) {
  const rand = createRandom(seed)
  const mood: Mood = forcedMood ?? (kind === 'night' ? 'night' : pick(DAYTIME_MOODS, rand))
  const palette = MOODS[mood]
  const gid = `ph-${Math.floor(rand() * 1e9)}`

  const sky = (
    <>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.skyTop} />
          <stop offset="100%" stopColor={palette.skyBottom} />
        </linearGradient>
        <linearGradient id={`${gid}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.sea[0]} />
          <stop offset="100%" stopColor={palette.sea[1]} />
        </linearGradient>
      </defs>
      <rect width={VIEW_W} height={VIEW_H} fill={`url(#${gid})`} />
    </>
  )

  const sunX = 40 + rand() * 240
  const sunY = 28 + rand() * 26
  const sun = (
    <g>
      <circle cx={sunX} cy={sunY} r="26" fill={palette.sun} opacity="0.25" />
      <circle cx={sunX} cy={sunY} r={mood === 'night' ? 11 : 15} fill={palette.sun} />
    </g>
  )

  const clouds = Array.from({ length: 3 }, (_, i) => {
    const cx = rand() * VIEW_W
    const cy = 20 + rand() * 40
    const s = 0.6 + rand() * 0.7
    return (
      <g key={`cloud-${i}`} opacity={mood === 'night' ? 0.18 : 0.5}>
        <ellipse cx={cx} cy={cy} rx={26 * s} ry={7 * s} fill="#fff" />
        <ellipse cx={cx + 14 * s} cy={cy - 4 * s} rx={16 * s} ry={6 * s} fill="#fff" />
      </g>
    )
  })

  const stars =
    mood === 'night'
      ? Array.from({ length: 22 }, (_, i) => (
          <circle
            key={`star-${i}`}
            cx={rand() * VIEW_W}
            cy={rand() * 90}
            r={rand() * 1.2 + 0.4}
            fill="#fff"
            opacity={0.4 + rand() * 0.5}
          />
        ))
      : null

  const ctx: SceneContext = {
    rand,
    mood,
    palette,
    gid,
    width: VIEW_W,
    height: VIEW_H,
    sky,
    sun,
    clouds,
    stars,
  }

  return renderScene(kind, ctx)
}
