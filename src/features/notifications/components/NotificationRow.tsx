import Icon from '@/components/icon'
import { cn } from '@/lib/cn'
import { formatRelativeTime } from '@/lib/format'
import type { AppNotification } from '@/types'
import { NOTIFICATION_META } from '../meta'

export interface NotificationRowProps {
  notification: AppNotification
  onOpen: (notification: AppNotification) => void
}

/**
 * 알림 한 줄.
 * 안 읽은 알림은 흰 바탕에 진한 글씨 + 종류별 색 아이콘 + 빨간 점.
 * 읽은(확인한) 알림은 회색 바탕에 글씨·아이콘을 모두 흐리게 눌러서 한눈에 구분되게 한다.
 */
export default function NotificationRow({ notification, onOpen }: NotificationRowProps) {
  const meta = NOTIFICATION_META[notification.type]
  const read = notification.read

  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      aria-label={`${read ? '읽은 알림' : '새 알림'}: ${notification.title}`}
      className={cn(
        'pressable flex w-full gap-3 px-5 py-4 text-left transition-colors',
        read ? 'bg-ink-50' : 'bg-white',
      )}
    >
      <span
        className={cn(
          'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
          read ? 'bg-ink-100 text-ink-300' : meta.className,
        )}
      >
        <Icon name={meta.icon} size={19} strokeWidth={1.9} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className={cn('text-[11px] font-bold', read ? 'text-ink-300' : 'text-brand-500')}>
            {meta.label}
          </span>
          <span className="text-[11px] text-ink-300">
            {formatRelativeTime(notification.createdAt)}
          </span>
        </span>
        <span
          className={cn(
            'mt-0.5 block text-[14px] leading-snug tracking-tight',
            read ? 'font-semibold text-ink-500' : 'font-extrabold text-ink-900',
          )}
        >
          {notification.title}
        </span>
        <span
          className={cn(
            'mt-1 block text-[12.5px] leading-relaxed',
            read ? 'text-ink-300' : 'text-ink-500',
          )}
        >
          {notification.body}
        </span>
      </span>

      {!read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-coral-500" />}
    </button>
  )
}
