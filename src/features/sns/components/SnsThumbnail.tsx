import Photo from '@/components/photo'
import Icon from '@/components/icon'
import { sceneOfSns } from '@/lib/scene'
import type { SnsContent } from '@/types'
import type { ThumbWidth } from '@/lib/thumb'

export interface SnsThumbnailProps {
  content: SnsContent
  className?: string
  /** 플랫폼 라벨 표기 방식 */
  labelStyle?: 'full' | 'short' | 'none'
  /** 불러올 사진 너비(px) — 크게 보여줄 때 키운다 */
  width?: ThumbWidth
}

export default function SnsThumbnail({
  content,
  className = 'h-[68px] w-[100px] rounded-xl',
  labelStyle = 'full',
  width = 320,
}: SnsThumbnailProps) {
  const isYoutube = content.platform === 'youtube'
  const isWeb = content.platform === 'web'

  return (
    <Photo seed={content.id} src={content.thumbnail} width={width} kind={sceneOfSns(content.platform)} className={className}>
      {labelStyle !== 'none' && (
        <span className="absolute bottom-1 left-1 flex items-center gap-1 rounded bg-ink-900/60 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
          <Icon name={isYoutube ? 'play' : isWeb ? 'link' : 'instagram'} size={9} />
          {labelStyle === 'full' ? (isYoutube ? 'YouTube' : isWeb ? '웹' : 'Reels') : isYoutube ? 'YT' : isWeb ? 'WEB' : 'IG'}
        </span>
      )}
    </Photo>
  )
}
