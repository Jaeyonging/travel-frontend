import { cn } from '@/lib/cn'
import type { FestivalStatus } from '@/lib/festival'

/**
 * 축제 상태 태그 두 개 — [진행 중][마감 D-3].
 *
 * 앞은 말(상태), 뒤는 숫자(남은 날)라 기준이 부딪히지 않습니다.
 * 앞은 옅게, 뒤는 채워서 눈이 남은 날에 먼저 가게 합니다.
 * 카드·목록·상세가 같은 모양을 쓰도록 한 곳에 둡니다.
 */
export default function FestivalTags({
  status,
  /** 사진 위에 얹을 때 — 배경이 뭐든 읽히게 진하게 칠합니다 */
  onPhoto = false,
  className,
}: {
  status: FestivalStatus
  onPhoto?: boolean
  className?: string
}) {
  const base = 'rounded-md px-1.5 py-[2px] text-[11px] font-extrabold tabular-nums'
  return (
    <span className={cn('inline-flex items-center gap-1', className)}>
      <span
        className={cn(
          base,
          onPhoto
            ? 'bg-white/90 text-ink-800'
            : status.state === 'open'
              ? 'bg-brand-50 text-brand-600'
              : 'bg-ink-100 text-ink-700',
        )}
      >
        {status.stateLabel}
      </span>
      {status.state !== 'closed' && (
        <span className={cn(base, status.urgent ? 'bg-coral-500 text-white' : 'bg-brand-600 text-white')}>
          {status.badge}
        </span>
      )}
    </span>
  )
}
