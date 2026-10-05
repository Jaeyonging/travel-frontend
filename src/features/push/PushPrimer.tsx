import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import Icon, { type IconName } from '@/components/icon'
import { Button, Sheet } from '@/components/ui'
import { openPushSettings, pushCapable, readPushStatus, requestPushPermission, type PushStatus } from '@/lib/push'

/**
 * 시스템 알림 권한 창을 띄우기 전에 "알림을 어디에 쓰는지" 먼저 보여주는 시트.
 * iOS 는 권한 창을 한 번 거절하면 앱에서 다시 띄울 수 없어서, 이유를 먼저 보여주고 사용자가 '알림 받기'를 눌렀을 때만 권한을 묻는다.
 * 앱 밖(브라우저)에서는 아무것도 하지 않는다. '나중에'를 누르면 7일 뒤에 다시 보여준다.
 */
type Reason = 'analysis' | 'trip' | 'toggle'

interface PushPrimerValue {
  /**
   * 권한이 필요한 동작 직전에 부른다. 시트를 보여주고 사용자가 고르면 끝난다 (권한을 안 줘도 reject 하지 않는다).
   * force: 이미 안내를 봤어도 다시 보여준다 (알림 화면의 토글처럼 사용자가 직접 켜려고 할 때)
   */
  ensurePushPermission: (reason: Reason, opts?: { force?: boolean }) => Promise<void>
}

const Ctx = createContext<PushPrimerValue | null>(null)
const KEY = 'gp:push-primed'
const LATER_DAYS = 7

function shouldAsk(): boolean {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return true
    if (raw === 'asked') return false
    const later = Number(raw)
    return Number.isFinite(later) ? Date.now() - later > LATER_DAYS * 86400000 : true
  } catch {
    return true
  }
}
function remember(v: 'asked' | 'later') {
  try { localStorage.setItem(KEY, v === 'asked' ? 'asked' : String(Date.now())) } catch { /* 무시 */ }
}

const ROWS: { icon: IconName; text: string }[] = [
  { icon: 'sparkle', text: '링크 분석이 끝나면 앱을 닫아도 알려드려요' },
  { icon: 'clock', text: '여행 전날 아침에 일정을 다시 알려드려요' },
]

export function PushPrimerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  // 시트를 열 때의 권한 상태 — 이미 거절한 기기는 권한 창을 다시 띄울 수 없어 '설정에서 켜기'로 보낸다
  const [status, setStatus] = useState<PushStatus | null>(null)
  const pending = useRef<(() => void) | null>(null)

  const finish = useCallback(() => {
    setOpen(false)
    const done = pending.current
    pending.current = null
    done?.()
  }, [])

  const ensurePushPermission = useCallback(
    (_reason: Reason, opts?: { force?: boolean }) =>
      new Promise<void>((resolve) => {
        if (!pushCapable()) return resolve()
        if (!opts?.force && !shouldAsk()) {
          // 이미 설명을 봤으면 시스템 권한만 (처음 한 번만 뜨고, 이미 정해졌으면 아무 일 없음)
          void requestPushPermission().finally(resolve)
          return
        }
        pending.current = resolve
        void readPushStatus().then((st) => {
          setStatus(st)
          setOpen(true)
        })
      }),
    [],
  )

  const allow = async () => {
    remember('asked')
    if (status === 'denied') await openPushSettings().catch(() => false)
    else await requestPushPermission().catch(() => {})
    finish()
  }
  const later = () => {
    remember('later')
    finish()
  }

  const value = useMemo(() => ({ ensurePushPermission }), [ensurePushPermission])
  return (
    <Ctx.Provider value={value}>
      {children}
      <Sheet open={open} onClose={later} title="알림을 켜 둘까요?">
        <ul className="mx-5 divide-y divide-ink-100">
          {ROWS.map((row) => (
            <li key={row.text} className="flex items-center gap-3 py-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <Icon name={row.icon} size={18} strokeWidth={2.2} />
              </span>
              <p className="text-[14px] font-semibold text-ink-800">{row.text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-2 px-5">
          <Button variant="outline" size="lg" className="flex-1" onClick={later}>
            나중에
          </Button>
          <Button size="lg" className="flex-[2]" onClick={() => void allow()}>
            {status === 'denied' ? '설정에서 켜기' : '알림 켜기'}
          </Button>
        </div>
      </Sheet>
    </Ctx.Provider>
  )
}

export function usePushPrimer() {
  const v = useContext(Ctx)
  if (!v) throw new Error('PushPrimerProvider 안에서만 쓸 수 있어요')
  return v
}
