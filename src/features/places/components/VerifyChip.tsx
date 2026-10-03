import { cn } from '@/lib/cn'
import { VERIFICATION_META } from '@/lib/constants'
import type { Verification } from '@/types'

export interface VerifyChipProps {
  level: Verification
  onClick?: () => void
}

/**
 * 링크 분석 결과에서만 쓰는 장소 확실도 배지 (확인됨 / 이름 비슷 / 위치 확인).
 * 담은 곳·일정처럼 이미 고른 장소에는 붙이지 않는다 — 출처는 장소 상세의 PlaceVerificationCard가 알려준다.
 */
export default function VerifyChip({ level, onClick }: VerifyChipProps) {
  const meta = VERIFICATION_META[level]

  return (
    <span
      onClick={onClick}
      title={meta.help}
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
        meta.className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
      {meta.label}
    </span>
  )
}
