import { useEffect, useState } from 'react'
import { Button } from '@/components/ui'
import { LogoMark } from '@/features/home/components/HomeHeader'
import { native } from '@/lib/native'

interface AppVersionPolicy {
  android?: { minVersionCode: number | null; latestVersionCode?: number | null }
  ios?: { minBuild: number | null; latestBuild?: number | null }
}

type Platform = 'android' | 'ios'

/** 지금 앱 안이면 플랫폼과 앱 버전 번호(안드로이드 versionCode, iOS 빌드 번호) */
function currentApp(): { platform: Platform; code: number } | null {
  if (typeof window === 'undefined') return null
  const android = window.AndroidApp
  if (android && typeof android.getVersionCode === 'function') {
    const code = Number(android.getVersionCode())
    return Number.isFinite(code) ? { platform: 'android', code } : null
  }
  const ios = native()
  if (ios?.build) {
    const code = Number.parseInt(ios.build, 10)
    return Number.isFinite(code) ? { platform: 'ios', code } : null
  }
  return null
}

function openStore(platform: Platform) {
  try {
    if (platform === 'android') window.AndroidApp?.openStoreListing()
    else void native()?.openStoreListing()
  } catch {
    /* 스토어를 못 열어도 화면은 그대로 둔다 */
  }
}

/** '나중에'를 누른 기록 — 같은 새 버전 안내는 하루에 한 번만 띄운다 */
const SNOOZE_KEY = 'gp:update-snooze'
const DAY_MS = 24 * 60 * 60 * 1000
function snoozed(latest: number) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SNOOZE_KEY) || 'null') as { latest: number; at: number } | null
    return Boolean(saved && saved.latest === latest && Date.now() - saved.at < DAY_MS)
  } catch {
    return false
  }
}
function snooze(latest: number) {
  try {
    window.localStorage.setItem(SNOOZE_KEY, JSON.stringify({ latest, at: Date.now() }))
  } catch {
    /* 저장이 안 되면 다음에 다시 물어본다 */
  }
}

/**
 * 권장 업데이트 — 강제 기준은 넘지만 최신 기준(ANDROID_LATEST_VERSION_CODE / IOS_LATEST_BUILD)보다 낮으면
 * 안내 팝업만 띄운다. '나중에'를 누르면 그대로 쓸 수 있고 하루 동안 다시 묻지 않는다.
 *
 * 강제 업데이트 — 앱 버전이 서버 기준(GET /api/app/version, .env 의 ANDROID_MIN_VERSION_CODE / IOS_MIN_BUILD)보다
 * 낮으면 화면 전체를 막고 스토어로 보낸다. 닫기 버튼은 없다.
 * 브라우저에서는 아무것도 하지 않고, 기준을 못 받아오면(네트워크 오류 등) 막지 않는다.
 */
export default function ForceUpdateGate() {
  const [blocked, setBlocked] = useState<Platform | null>(null)
  const [suggested, setSuggested] = useState<{ platform: Platform; latest: number } | null>(null)

  useEffect(() => {
    const app = currentApp()
    if (!app) return
    let alive = true
    const check = () =>
      fetch('/api/app/version', { cache: 'no-store' })
        .then((r) => (r.ok ? (r.json() as Promise<AppVersionPolicy>) : null))
        .then((policy) => {
          if (!alive || !policy) return
          const min = app.platform === 'android' ? policy.android?.minVersionCode : policy.ios?.minBuild
          const latest = app.platform === 'android' ? policy.android?.latestVersionCode : policy.ios?.latestBuild
          const mustUpdate = Boolean(min && app.code < min)
          setBlocked(mustUpdate ? app.platform : null)
          setSuggested(!mustUpdate && latest && app.code < latest && !snoozed(latest) ? { platform: app.platform, latest } : null)
        })
        .catch(() => {})
    void check()
    // 백그라운드에 오래 있다가 돌아온 경우에도 다시 확인
    const onVisible = () => document.visibilityState === 'visible' && void check()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  useEffect(() => {
    if (!blocked) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [blocked])

  if (!blocked && suggested) {
    const later = () => {
      snooze(suggested.latest)
      setSuggested(null)
    }
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-title"
        className="fixed inset-0 z-[1000] flex items-center justify-center bg-ink-900/45 px-8"
      >
        <div className="w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-card">
          <LogoMark className="mx-auto h-12 w-12" />
          <h2 id="update-title" className="mt-3 text-[18px] font-extrabold tracking-tight text-ink-900">
            새 버전이 나왔어요
          </h2>
          <div className="mt-5 flex gap-2">
            <Button variant="soft" full onClick={later}>
              나중에
            </Button>
            <Button full onClick={() => openStore(suggested.platform)}>
              업데이트
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!blocked) return null
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="force-update-title"
      className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-paper px-8 text-center"
    >
      <LogoMark className="h-16 w-16 drop-shadow-sm" />
      <h1 id="force-update-title" className="mt-5 text-[22px] font-extrabold tracking-tight text-ink-900">
        새 버전으로 업데이트해 주세요
      </h1>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-500">
        강원 플랜잇이 새로워졌어요.
        <br />
        최신 버전에서 계속 이용할 수 있어요.
      </p>
      <div className="mt-8 w-full max-w-xs">
        <Button size="lg" full onClick={() => openStore(blocked)}>
          업데이트하기
        </Button>
      </div>
    </div>
  )
}
