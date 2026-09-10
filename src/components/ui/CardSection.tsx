import type { ReactNode } from 'react'
import Icon, { type IconName } from '@/components/icon'
import { cn } from '@/lib/cn'

/**
 * 예전엔 카드마다 성격에 맞는 색(앰버·바다·산호·밤)을 머리띠로 깔았다.
 * 그런데 카드가 서너 장 이어지는 화면(일정 만들기)에서는 한 화면이 통째로 무지개가 됐고,
 * 색이 "무엇을 뜻하는지"도 알려주지 못했다 — 그냥 순서대로 돌아가는 색이었다.
 *
 * 지금은 UI 구조에 쓰는 색을 숲색 하나로 통일한다.
 * 카드 경계는 색이 아니라 흰 카드 + 테두리 + 아래 구분선으로 읽힌다.
 * accent 값은 호출부를 그대로 두려고 남겨두지만, 'muted' 외에는 전부 같은 모습이다.
 */
export type CardAccent = 'forest' | 'sea' | 'amber' | 'coral' | 'night' | 'ink' | 'muted'

export interface CardSectionProps {
  title: string
  /** 제목 아래 한 줄 설명 */
  desc?: string
  /** 머리글 왼쪽 아이콘 (step과 함께 쓰지 않는다) */
  icon?: IconName
  /** 아이콘 대신 넣는 순서 번호 — 여러 장을 차례로 채우는 화면용 */
  step?: number
  /** 남겨둔 값. 'muted'만 회색으로 눕히고 나머지는 모두 숲색 한 가지다 */
  accent?: CardAccent
  /** 머리글 오른쪽에 붙는 보조 요소 (개수 배지, 수정 버튼 등) */
  right?: ReactNode
  children: ReactNode
  className?: string
  /** 본문 안쪽 여백을 직접 잡고 싶을 때 (목록을 가장자리까지 붙일 때) */
  bare?: boolean
}

/** 머리글이 달린 흰 카드 */
export default function CardSection({
  title,
  desc,
  icon,
  step,
  accent = 'forest',
  right,
  children,
  className,
  bare = false,
}: CardSectionProps) {
  const muted = accent === 'muted'
  return (
    <div className={cn('surface overflow-hidden', className)}>
      <div className="card-head">
        {step !== undefined ? (
          <span
            className={cn(
              'grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full text-[12.5px] font-extrabold tabular-nums',
              muted ? 'bg-ink-100 text-ink-500' : 'bg-brand-500 text-white',
            )}
          >
            {step}
          </span>
        ) : icon ? (
          <span
            className={cn(
              'grid h-[26px] w-[26px] shrink-0 place-items-center rounded-lg',
              muted ? 'bg-ink-100 text-ink-500' : 'bg-brand-50 text-brand-500',
            )}
          >
            <Icon name={icon} size={15} strokeWidth={2.2} />
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[14.5px] font-extrabold tracking-tight text-ink-900">{title}</h2>
          {desc && <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-ink-500">{desc}</p>}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
      <div className={bare ? undefined : 'p-4'}>{children}</div>
    </div>
  )
}
