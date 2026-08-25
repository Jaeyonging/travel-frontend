import Icon from '@/components/icon'
import { formatViews } from '@/lib/format'
import type { SnsContent } from '@/types'
import SnsThumbnail from './SnsThumbnail'

/** 분석 결과 화면 상단의 원본 콘텐츠 요약 — 누르면 원본 영상(유튜브)으로 이동 */
export default function SnsSourceCard({ content }: { content: SnsContent }) {
  return (
    <a
      href={content.url}
      target="_blank"
      rel="noopener noreferrer"
      className="pressable flex gap-3 px-5 pb-4 pt-3 active:bg-ink-50"
      aria-label="원본 영상 열기"
    >
      <SnsThumbnail content={content} className="h-[76px] w-[110px] shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-[14px] font-bold leading-snug">{content.title}</p>
        <p className="mt-1 text-[11.5px] text-ink-500">
          {content.channel}{content.views > 0 && ` · 조회 ${formatViews(content.views)}`}
        </p>
        <p className="mt-1.5 flex items-center gap-1 text-[11.5px] font-bold text-brand-600">
          {content.platform === 'youtube' ? '유튜브에서 영상 보기' : '원본 보기'}
          <Icon name="chevron-right" size={13} strokeWidth={2.4} />
        </p>
      </div>
    </a>
  )
}
