import { memo } from 'react'
import Icon from '@/components/icon'
import { formatRelativeTime } from '@/lib/format'
import { placeTitle } from '@/lib/placeName'
import type { SnsContent } from '@/types'
import SnsThumbnail from './SnsThumbnail'

export interface LinkLibraryRowProps {
  content: SnsContent
  placeCount: number
  /** 장소가 많은 도시 순 */
  cities: string[]
  /** 대표 장소 이름 */
  placeNames: string[]
  /** 내가 분석한 링크인지 (모두의 링크 목록에서 표시) */
  mine?: boolean
  /** 링크 주소를 인자로 받는다 — 부모가 같은 함수를 넘기면 다음 쪽이 붙을 때 이미 그린 줄을 다시 그리지 않는다(memo) */
  onOpen: (url: string) => void
}

/** 분석한 링크 모아보기의 한 줄 — 목록 안에서는 평평하게, 구분선으로만 나눈다 */
function LinkLibraryRow({ content, placeCount, cities, placeNames, mine, onOpen }: LinkLibraryRowProps) {
  const names = placeNames.map(placeTitle).filter(Boolean)
  const rest = placeCount - names.length
  return (
    <button
      type="button"
      onClick={() => onOpen(content.url)}
      className="pressable flex w-full gap-3 px-4 py-3.5 text-left active:bg-ink-50"
    >
      <SnsThumbnail content={content} labelStyle="short" className="h-[72px] w-[104px] shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-[14px] font-bold leading-snug text-ink-900">{content.title}</p>
        <p className="mt-0.5 truncate text-[11.5px] text-ink-500">
          {content.channel}
          {content.analyzedAt && ` · ${formatRelativeTime(content.analyzedAt)} 분석`}
          {mine && <span className="font-bold text-brand-600"> · 내가 분석</span>}
        </p>
        <p className="mt-1.5 flex items-center gap-1 text-[12px] font-bold text-brand-600">
          <Icon name="pin" size={12} strokeWidth={2.4} className="shrink-0" />
          <span className="shrink-0">장소 {placeCount}곳</span>
          {cities.length > 0 && <span className="truncate font-semibold text-ink-500">· {cities.join(' · ')}</span>}
        </p>
        {names.length > 0 && (
          <p className="mt-0.5 truncate text-[12px] text-ink-500">
            {names.join(', ')}
            {rest > 0 && ` 외 ${rest}곳`}
          </p>
        )}
      </div>
      <Icon name="chevron-right" size={18} className="shrink-0 self-center text-ink-300" />
    </button>
  )
}

export default memo(LinkLibraryRow)
