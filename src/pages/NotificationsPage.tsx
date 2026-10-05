import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, EmptyState } from '@/components/ui'
import Icon from '@/components/icon'
import { cn } from '@/lib/cn'
import { openPushSettings, readPushStatus, type PushStatus } from '@/lib/push'
import { usePushPrimer } from '@/features/push/PushPrimer'
import { TopBar } from '@/components/layout'
import { useToast } from '@/components/feedback'
import { NotificationRow } from '@/features/notifications'
import { relativeGroup } from '@/lib/format'
import { useNotifications } from '@/store'
import { ROUTES } from '@/app/routes'
import type { AppNotification } from '@/types'

const GROUP_ORDER = ['오늘', '어제', '지난 알림']

/**
 * 앱 알림 켜짐/꺼짐 — 앱 안에서만 보인다. 켜져 있으면 토글 on.
 * 꺼진 상태에서 토글을 누르면: 아직 안 물어봤으면 안내 시트 → 시스템 권한 창, 이미 거절했으면 시스템 설정의 이 앱 알림 화면을 연다.
 * 켜진 상태에서 누르면 설정 화면으로 (앱에서 직접 끌 수는 없다)
 */
function PushToggle() {
  const [status, setStatus] = useState<PushStatus | null>(null)
  const { ensurePushPermission } = usePushPrimer()
  const toast = useToast()
  const refresh = () => { void readPushStatus().then(setStatus) }
  useEffect(() => {
    refresh()
    // 설정 앱에 갔다가 돌아오면 다시 읽는다
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])
  if (!status) return null
  const on = status === 'granted'
  const toggle = async () => {
    if (on) {
      const opened = await openPushSettings()
      if (!opened) toast('기기 설정에서 알림을 끌 수 있어요', 'default')
      return
    }
    if (status === 'notDetermined') {
      await ensurePushPermission('analysis')
      // iOS 는 권한 창이 닫힌 뒤 바로, 안드로이드는 잠시 뒤에 반영된다
      refresh()
      window.setTimeout(refresh, 1200)
      return
    }
    const opened = await openPushSettings()
    if (!opened) toast('기기 설정에서 알림을 켤 수 있어요', 'default')
  }
  return (
    <div className="mx-5 mt-3 flex items-center gap-3 rounded-[18px] bg-white px-4 py-3 ring-1 ring-inset ring-ink-100">
      <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-xl', on ? 'bg-brand-50 text-brand-600' : 'bg-ink-50 text-ink-400')}>
        <Icon name="bell" size={16} strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-extrabold text-ink-900">앱 알림</p>
        <p className="text-[11.5px] text-ink-500">{on ? '분석 완료와 여행 전날 알림을 받아요' : '꺼져 있어요. 켜면 분석 완료와 여행 전날에 알려드려요'}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="앱 알림"
        onClick={() => void toggle()}
        className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-brand-500' : 'bg-ink-200')}
      >
        <span className={cn('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform', on ? 'translate-x-[22px]' : 'translate-x-0.5')} />
      </button>
    </div>
  )
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } =
    useNotifications()

  // 날짜별로 묶어서 보여줍니다
  const groups = useMemo(() => {
    const map = new Map<string, AppNotification[]>()
    for (const item of notifications) {
      const key = relativeGroup(item.createdAt)
      const list = map.get(key) ?? []
      list.push(item)
      map.set(key, list)
    }
    return GROUP_ORDER.filter((key) => map.has(key)).map((key) => ({
      title: key,
      items: map.get(key)!,
    }))
  }, [notifications])

  const open = (notification: AppNotification) => {
    markNotificationRead(notification.id)
    if (notification.snsUrl) {
      navigate(notification.to, { state: { url: notification.snsUrl } })
      return
    }
    navigate(notification.to)
  }

  if (notifications.length === 0) {
    return (
      <div>
        <TopBar title="알림" back />
        <PushToggle />
        <EmptyState
          icon="bell"
          title="새로운 알림이 없어요"
          description="링크 분석이 끝났을 때와 여행 전날에 알려드려요."
          action={<Button onClick={() => navigate(ROUTES.home)}>홈으로</Button>}
        />
      </div>
    )
  }

  return (
    <div className="pb-6">
      <TopBar
        title="알림"
        back
        right={
          unreadCount > 0 && (
            <button
              type="button"
              onClick={() => {
                markAllNotificationsRead()
                toast('모두 읽음으로 표시했어요')
              }}
              className="pressable rounded-lg px-2 py-1.5 text-[12.5px] font-bold text-brand-600"
            >
              모두 읽음
            </button>
          )
        }
      />

      <PushToggle />

      {unreadCount > 0 && (
        <p className="px-5 pb-1 pt-3 text-[12.5px] font-semibold text-ink-500">
          읽지 않은 알림 {unreadCount}개
        </p>
      )}

      {groups.map((group) => (
        <section key={group.title} className="pt-3">
          <h2 className="px-5 pb-1 text-[12px] font-extrabold text-ink-300">{group.title}</h2>
          <ul className="sheet mx-5 divide-y divide-ink-100">
            {group.items.map((item) => (
              <li key={item.id}>
                <NotificationRow notification={item} onOpen={open} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="pt-6">
</div>
    </div>
  )
}
