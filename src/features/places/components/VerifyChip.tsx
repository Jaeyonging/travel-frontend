import Icon from '@/components/icon'
import { cn } from '@/lib/cn'
import { VERIFICATION_META } from '@/lib/constants'
import type { Verification } from '@/types'

export interface VerifyChipProps {
  level: Verification
  /**
   * 목록처럼 같은 배지가 줄줄이 반복되는 곳에서는 '확정'을 작은 체크 하나로 줄입니다.
   * 확인이 필요한 '유력'·'확인필요'만 배지로 눈에 띄게 남깁니다.
   */
  subtle?: boolean
  onClick?: () => void
}

/** 공공데이터 검증 3단계 배지 (확정 / 유력 / 확인필요) */
export default function VerifyChip({ level, subtle, onClick }: VerifyChipProps) {
  const meta = VERIFICATION_META[level]

  if (subtle && level === 'confirmed') {
    return (
      <span
        title={meta.help}
        aria-label={meta.label}
        className="inline-grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full bg-brand-100 text-brand-500"
      >
        <Icon name="check" size={10} strokeWidth={3} />
      </span>
    )
  }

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
