import type { ReactNode } from 'react'
import Icon, { type IconName } from '@/components/icon'

export interface EmptyStateProps {
  icon?: IconName
  title: string
  description?: ReactNode
  action?: ReactNode
  /** 아래에 다른 내용이 이어질 때 세로 여백을 줄임 */
  compact?: boolean
}

/**
 * 비어 있는 화면. 회색 상자 대신 손으로 그린 듯한 강원 능선을 두고,
 * 점선 경로가 천천히 흘러가며 "아직 여정이 시작되지 않았다"는 느낌을 줍니다.
 */
export default function EmptyState({ icon = 'search', title, description, action, compact }: EmptyStateProps) {
  return (
    <div className={compact ? 'px-8 pb-8 pt-10 text-center' : 'px-8 py-16 text-center'}>
      <div className="relative mx-auto h-[104px] w-[168px]">
        <svg viewBox="0 0 168 104" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="es-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fbfbfa" />
              <stop offset="100%" stopColor="#e9efe9" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="160" height="96" rx="18" fill="url(#es-sky)" />
          <circle cx="126" cy="32" r="11" fill="#e0bd85" opacity=".85" className="animate-float" />
          {/* 뒷산 */}
          <path d="M4 78 L44 40 L72 72 L96 48 L134 78 Z" fill="#b0cbb9" opacity=".8" />
          {/* 앞산 */}
          <path d="M14 82 L52 52 L86 82 Z" fill="#3f7a63" />
          <path d="M52 52 L62 61 L52 66 L42 61 Z" fill="#ffffff" opacity=".85" />
          {/* 들판 */}
          <rect x="4" y="78" width="160" height="22" fill="#e9efe9" />
          {/* 흘러가는 점선 경로 */}
          <path
            d="M16 94 C 48 82, 76 100, 104 88 S 150 80, 158 90"
            fill="none"
            stroke="#1b4d3c"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="4 8"
            opacity=".55"
            className="animate-dash-flow"
          />
          <rect x="4" y="4" width="160" height="96" rx="18" fill="none" stroke="#e3e3df" strokeWidth="1.5" />
        </svg>
        <span className="absolute -bottom-1 right-3 grid h-10 w-10 place-items-center rounded-2xl bg-white text-brand-500 shadow-card">
          <Icon name={icon} size={19} strokeWidth={2.1} />
        </span>
      </div>
      <p className="mt-6 text-[17px] font-extrabold tracking-tight">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-[30ch] text-[13px] leading-relaxed text-ink-500">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
