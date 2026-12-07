import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon, { type IconName } from '@/components/icon'
import { Badge, Button, CardSection, Chip, Divider, Sheet } from '@/components/ui'
import { TopBar } from '@/components/layout'
import { useToast } from '@/components/feedback'
import { useAuth } from '@/features/auth'
import { useVisits, VisitForm } from '@/features/visits'
import { placeTitle } from '@/lib/placeName'
import { cn } from '@/lib/cn'

const GANGWON_CITIES = ['춘천', '원주', '강릉', '동해', '태백', '속초', '삼척', '홍천', '횡성', '영월', '평창', '정선', '철원', '화천', '양구', '인제', '고성', '양양']
import DevErrorSimulator from '@/features/settings/DevErrorSimulator'
import { usePwaInstall } from '@/hooks'
import { isAndroidApp, isIosGoogleApp, isNativeCancel } from '@/lib/native'
import { renderGoogleButton } from '@/lib/google'
import { COMPANION_OPTIONS, PACE_OPTIONS, TRANSPORT_OPTIONS, CATEGORY_META } from '@/lib/constants'
import type { Place, PlaceVisit, TasteProfile } from '@/types'
import { api } from '@/lib/api'
import { useCandidates, useCatalog, useTrip } from '@/store'
import { ROUTES } from '@/app/routes'
import { hasPendingSharedLink } from '@/lib/sharedLink'

type MenuAction = 'notifications' | 'guide' | 'install' | 'share' | 'privacy' | 'insights'
const MENU: { icon: IconName; label: string; action: MenuAction }[] = [
  { icon: 'bell', label: '알림', action: 'notifications' },
  { icon: 'search', label: '사용법', action: 'guide' },
  { icon: 'chart', label: '강원 여행 인사이트', action: 'insights' },
  { icon: 'pin', label: '홈 화면에 앱으로 추가', action: 'install' },
  { icon: 'share', label: '친구에게 앱 공유하기', action: 'share' },
  { icon: 'shield', label: '데이터 및 개인정보', action: 'privacy' },
]

const APP_URL = 'https://travel.jaeyonging.com/'

/** 앱 링크 공유: 기기 공유 시트가 있으면 그걸, 없으면 클립보드 복사 */
async function shareApp(): Promise<'shared' | 'copied' | 'failed'> {
  const data = { title: '강원 플랜잇', text: '유튜브 링크 하나로 강원도 여행 일정 만들기', url: APP_URL }
  if (navigator.share) {
    try {
      await navigator.share(data)
      return 'shared'
    } catch (e) {
      /* 사용자가 취소(AbortError) → 복사로 폴백하지 않고 조용히 */
      return (e as { name?: string })?.name === 'AbortError' ? 'shared' : 'failed'
    }
  }
  try {
    await navigator.clipboard.writeText(APP_URL)
    return 'copied'
  } catch {
    return 'failed'
  }
}

/** 비로그인 상태의 로그인 유도 카드 */
/** 구글 4색 G 마크 — 흰 바탕 버튼용 */
function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.71A5.41 5.41 0 0 1 3.68 9c0-.59.1-1.17.29-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.04l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  )
}

function LoginCard() {
  const toast = useToast()
  const { kakaoReady, appleReady, googleReady, googleClientId, startKakaoLogin, loginGuest, loginApple, loginGoogle, expired } = useAuth()
  const [busy, setBusy] = useState(false)

  // Google: 안드로이드 앱은 네이티브 계정 선택창(Credential Manager), 브라우저는 GIS 공식 버튼.
  // GIS 콜백은 한 번 등록되면 바뀌지 않으므로 최신 핸들러를 ref로 넘긴다
  const handleGoogle = async (idToken?: string) => {
    setBusy(true)
    try {
      const user = await loginGoogle(idToken)
      toast(`${user.nickname}님, 반가워요!`, 'success')
    } catch (e) {
      // 실패하면 항상 알린다. 안드로이드 앱은 계정 선택창이 뜨지도 않고 '취소'로 끝나는 경우가 있어(서명 키·계정 설정 문제) 취소도 실패로 보여준다
      const raw = (e as { serverMessage?: string; message?: string })?.serverMessage || (e as Error)?.message || ''
      const reason = isNativeCancel(e) ? '취소됨' : raw === 'no_response' ? '앱에서 응답이 없어요' : raw === 'failed' ? '' : raw.slice(0, 80)
      toast(`Google 로그인에 실패했어요.${reason ? ` (${reason})` : ''}`, 'warn')
    } finally {
      setBusy(false)
    }
  }
  const googleHandlerRef = useRef(handleGoogle)
  googleHandlerRef.current = handleGoogle
  const googleHost = useRef<HTMLDivElement>(null)
  const useGisButton = googleReady && !isAndroidApp() && !isIosGoogleApp() && Boolean(googleClientId)
  useEffect(() => {
    const host = googleHost.current
    if (!useGisButton || !host || !googleClientId) return
    renderGoogleButton(host, googleClientId, (idToken) => void googleHandlerRef.current(idToken)).catch(() => {
      // 스크립트 차단 등 — 버튼만 비워 두고 다른 로그인은 그대로 쓸 수 있게 한다
    })
  }, [useGisButton, googleClientId])

  // iOS 앱: App Store 규정(4.8)상 카카오 같은 외부 로그인을 제공하면 Apple 로그인도 같은 크기로 함께 둔다
  const handleApple = async () => {
    setBusy(true)
    try {
      const user = await loginApple()
      toast(`${user.nickname}님, 반가워요!`, 'success')
    } catch (e) {
      toast(isNativeCancel(e) ? 'Apple 로그인에 실패했어요. (취소됨)' : 'Apple 로그인에 실패했어요. 잠시 후 다시 시도해 주세요.', 'warn')
    } finally {
      setBusy(false)
    }
  }

  const handleKakao = () => {
    if (!startKakaoLogin()) {
      toast('카카오 로그인은 준비 중이에요. 게스트로 시작해 보세요.', 'warn')
    }
  }

  const [guestBusy, setGuestBusy] = useState(false)
  const handleGuest = async () => {
    setBusy(true)
    setGuestBusy(true)
    try {
      await loginGuest()
      toast('게스트로 시작했어요 · 24시간 동안 유지돼요', 'success')
    } catch {
      toast('로그인에 실패했어요. 잠시 후 다시 시도해 주세요.', 'warn')
    } finally {
      setBusy(false)
      setGuestBusy(false)
    }
  }

  return (
    <div className="surface mx-5 my-4 overflow-hidden">
      <div className="px-5 pt-5">
        <p className="text-[21px] font-extrabold leading-tight tracking-[-0.03em] text-ink-900">
          {expired ? '다시 로그인해 주세요' : '로그인하고 여행을 저장하세요'}
        </p>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-500">
          어느 기기에서든 이어서 볼 수 있어요.
        </p>
      </div>

      <div className="p-5">
      {expired && (
        <div className="mb-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5">
          <Icon name="alert" size={15} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="text-[12px] leading-relaxed text-amber-700">
            로그인이 만료됐어요. 담은 곳과 일정은 그대로예요.
          </p>
        </div>
      )}
      <div className="space-y-2">
        {appleReady && (
          <button
            type="button"
            onClick={handleApple}
            disabled={busy}
            className="pressable flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-black text-[14px] font-extrabold text-white disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden>
              <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
            </svg>
            Apple로 로그인
          </button>
        )}
        <button
          type="button"
          onClick={handleKakao}
          disabled={busy}
          className="pressable flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FEE500] text-[14px] font-extrabold text-ink-900 disabled:opacity-60"
        >
          카카오로 시작하기
          {!kakaoReady && <span className="text-[11px] font-bold text-ink-500">(준비 중)</span>}
        </button>
        {googleReady && (isAndroidApp() || isIosGoogleApp()) && (
          <button
            type="button"
            onClick={() => void handleGoogle()}
            disabled={busy}
            className="pressable flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white text-[14px] font-extrabold text-ink-900 ring-1 ring-inset ring-black/10 disabled:opacity-60"
          >
            <GoogleMark />
            Google로 계속하기
          </button>
        )}
        {useGisButton && <div ref={googleHost} className="flex min-h-12 w-full items-center justify-center" />}
        <Button variant="outline" size="lg" full onClick={handleGuest} disabled={busy}>
          {guestBusy ? '시작하는 중…' : '게스트로 둘러보기'}
        </Button>
      </div>
      </div>
    </div>
  )
}

export default function MyPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user, token, isLoggedIn, logout, withdraw } = useAuth()
  const visits = useVisits()
  const { candidates } = useCandidates()
  const { places } = useCatalog()
  const { condition, setCondition } = useTrip()
  const { canInstall, installed, install } = usePwaInstall()
  const [confirmWithdraw, setConfirmWithdraw] = useState(false)
  const [busy, setBusy] = useState(false)
  // 다녀온 곳 — 누른 시군의 기록 목록, 그 안에서 고치는 기록
  const [visitCity, setVisitCity] = useState<string | null>(null)
  const [visitEdit, setVisitEdit] = useState<PlaceVisit | null>(null)
  const [visitBusy, setVisitBusy] = useState(false)
  const cityVisits = visitCity
    ? visits.visits.filter((v) => v.city === visitCity).sort((a, b) => (b.visitedOn ?? '').localeCompare(a.visitedOn ?? ''))
    : []

  // 공유 진입에서 "로그인하고 계속"으로 왔다면, 로그인이 끝나는 순간 홈으로 돌려보내 이어간다 (lib/sharedLink.ts)
  useEffect(() => {
    if (isLoggedIn && hasPendingSharedLink()) navigate(ROUTES.home, { replace: true })
  }, [isLoggedIn, navigate])

  // 담은 곳으로 본 내 취향: 많이 담은 도시, 분류 비율
  const cityCounts = Object.entries(
    candidates.reduce<Record<string, number>>((m, p) => ((m[p.city] = (m[p.city] || 0) + 1), m), {}),
  ).sort((a, b) => b[1] - a[1])
  const categoryCounts = Object.entries(
    candidates.reduce<Record<string, number>>((m, p) => ((m[p.category] = (m[p.category] || 0) + 1), m), {}),
  ).sort((a, b) => b[1] - a[1])
  const regionOfCity = (city: string) => places.find((p) => p.city === city)?.regionId

  // 로그인했으면 서버가 담은 곳·일정·분석한 링크를 함께 읽어 집계한 취향을 쓴다 (AI챗봇과 같은 집계).
  // 못 받았거나 아직 데이터가 적으면 위의 기기 집계(담은 곳만)로 보여준다
  const [taste, setTaste] = useState<TasteProfile | null>(null)
  const savedCount = candidates.length
  useEffect(() => {
    if (!token) return setTaste(null)
    let alive = true
    // 담은 곳이 계정에 올라간 뒤에 읽도록 조금 늦춘다
    const timer = window.setTimeout(() => {
      api.getMyTaste(token).then((t) => alive && setTaste(t)).catch(() => alive && setTaste(null))
    }, 600)
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [token, savedCount])
  const tasteReady = Boolean(taste?.ready)

  const handleInstall = async () => {
    if (installed) return toast('이미 앱으로 설치돼 있어요', 'default')
    const outcome = await install()
    if (outcome === 'unavailable') toast('브라우저 메뉴에서 "홈 화면에 추가"를 눌러 설치할 수 있어요', 'default')
  }
  const handleMenu = async (action: MenuAction) => {
    if (action === 'notifications') return navigate(ROUTES.notifications)
    if (action === 'guide') return navigate(ROUTES.guide)
    if (action === 'privacy') return navigate(ROUTES.privacy)
    if (action === 'insights') return navigate(ROUTES.insights)
    if (action === 'install') return handleInstall()
    const r = await shareApp()
    if (r === 'copied') toast('앱 주소를 복사했어요', 'success')
    else if (r === 'failed') toast('공유할 수 없어요. 주소를 직접 전달해 주세요.', 'warn')
  }
  const handleLogout = () => {
    logout()
    toast('로그아웃했어요', 'default')
  }
  const handleWithdraw = async () => {
    setBusy(true)
    try {
      await withdraw()
      setConfirmWithdraw(false)
      toast('계정과 저장된 데이터를 삭제했어요', 'default')
    } catch {
      toast('탈퇴 처리에 실패했어요. 잠시 후 다시 시도해 주세요.', 'warn')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pb-10">
      <TopBar title="MY" />

      {/* 계정 */}
      {isLoggedIn && user ? (
        <div className="surface mx-5 mt-4 flex items-center gap-3 p-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#FEE500] text-ink-900">
            {user.profileImage ? <img src={user.profileImage} alt="" className="h-full w-full object-cover" /> : <Icon name="user" size={24} strokeWidth={1.9} />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[17px] font-extrabold tracking-tight">{user.nickname}님</p>
              <Badge className="bg-ink-50 text-ink-500">{user.isGuest ? '게스트' : user.provider === 'apple' ? 'Apple' : user.provider === 'google' ? 'Google' : '카카오'}</Badge>
            </div>
            {user.isGuest && <p className="mt-0.5 text-[12px] text-ink-500">24시간 뒤 사라져요</p>}
          </div>
          <button type="button" onClick={handleLogout} className="pressable shrink-0 rounded-lg px-2 py-1.5 text-[12px] font-bold text-ink-500">
            로그아웃
          </button>
        </div>
      ) : (
        <LoginCard />
      )}

      <div className="h-4" />

      {/* 내 취향 — 서버 집계가 있으면 그것, 없으면 담은 곳만으로 */}
      {tasteReady && taste ? (
        <section className="px-5 pb-4">
          <CardSection icon="sparkle" title="내 취향">
            {taste.summary && <p className="text-[15px] font-extrabold leading-snug tracking-[-0.02em] text-ink-900">{taste.summary}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {taste.themes.map((t) => (
                <span key={t.id} className="rounded-[10px] bg-brand-50 px-3 py-1.5 text-[12.5px] font-bold text-brand-700">
                  {t.label} {Math.round(t.share * 100)}%
                </span>
              ))}
              {taste.cities.map((c) => (
                <button
                  key={c.city}
                  type="button"
                  onClick={() => navigate(ROUTES.explore, { state: { regionId: regionOfCity(c.city) } })}
                  className="pressable rounded-[10px] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-ink-700 ring-1 ring-inset ring-ink-200"
                >
                  {c.city} {c.count}곳
                </button>
              ))}
              {taste.traits.map((t) => (
                <span key={t} className="rounded-[10px] bg-ink-50 px-3 py-1.5 text-[12.5px] font-semibold text-ink-500">
                  {t}
                </span>
              ))}
            </div>
            <Button variant="soft" size="md" full className="mt-3.5" onClick={() => navigate(ROUTES.chat)}>
              <Icon name="chat" size={16} strokeWidth={2.1} />
              AI챗봇에게 추천받기
            </Button>
          </CardSection>
        </section>
      ) : candidates.length > 0 && (
        <section className="px-5 pb-4">
          <CardSection icon="bookmark" title="내 취향">
          <div className="flex flex-wrap gap-1.5">
            {cityCounts.slice(0, 4).map(([city, n]) => (
              <button
                key={city}
                type="button"
                onClick={() => navigate(ROUTES.explore, { state: { regionId: regionOfCity(city) } })}
                className="pressable rounded-[10px] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-ink-700 ring-1 ring-inset ring-ink-200"
              >
                {city} {n}곳
              </button>
            ))}
            {categoryCounts.slice(0, 3).map(([cat, n]) => (
              <span key={cat} className="rounded-[10px] bg-ink-50 px-3 py-1.5 text-[12.5px] font-semibold text-ink-500">
                {CATEGORY_META[cat as Place['category']].label} {Math.round((n / candidates.length) * 100)}%
              </span>
            ))}
          </div>
          </CardSection>
        </section>
      )}

      {/* 다녀온 곳 — 시군 도장 */}
      {isLoggedIn && (
        <section className="px-5 pb-4">
          <CardSection icon="check" title={`다녀온 곳 ${visits.visits.length}곳`}>
            <div className="grid grid-cols-6 gap-1.5">
              {GANGWON_CITIES.map((city) => {
                const n = visits.visits.filter((v) => v.city === city).length
                return (
                  <button
                    key={city}
                    type="button"
                    disabled={!n}
                    aria-label={n ? `${city} 다녀온 곳 ${n}곳 보기` : `${city} 아직 없음`}
                    onClick={() => {
                      setVisitEdit(null)
                      setVisitCity(city)
                    }}
                    className={cn(
                      'flex h-11 flex-col items-center justify-center rounded-xl text-[12px] font-extrabold',
                      n ? 'pressable-sm bg-brand-500 text-white' : 'bg-ink-50 text-ink-300',
                    )}
                  >
                    {city}
                    {n > 0 && <span className="text-[10px] font-bold leading-none opacity-90">{n}</span>}
                  </button>
                )
              })}
            </div>
          </CardSection>
        </section>
      )}

      {/* 기본 여행 설정 */}
      <section className="px-5 pb-4">
        <CardSection
          icon="route"
          accent="sea"
          title="기본 여행 설정"
        >
        <div className="space-y-3">
          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-ink-500">이동</p>
            <div className="flex gap-1.5">
              {TRANSPORT_OPTIONS.map((o) => (
                <Chip key={o.id} size="sm" active={condition.transport === o.id} onClick={() => setCondition({ ...condition, transport: o.id })}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-ink-500">동행</p>
            <div className="flex flex-wrap gap-1.5">
              {COMPANION_OPTIONS.map((o) => (
                <Chip key={o.id} size="sm" active={condition.companion === o.id} onClick={() => setCondition({ ...condition, companion: o.id })}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-ink-500">하루 템포</p>
            <div className="flex gap-1.5">
              {PACE_OPTIONS.map((o) => (
                <Chip key={o.id} size="sm" active={condition.pace === o.id} onClick={() => setCondition({ ...condition, pace: o.id })}>
                  {o.label} {o.sub}
                </Chip>
              ))}
            </div>
          </div>
        </div>
        </CardSection>
      </section>

      {/* 설정 */}
      <CardSection icon="shield" accent="ink" title="설정" className="mx-5" bare>
      <ul className="divide-y divide-ink-100">
        {MENU.filter((m) => m.action !== 'install' || !installed).map((menu) => (
          <li key={menu.label}>
            <button type="button" onClick={() => handleMenu(menu.action)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-ink-50 active:bg-ink-100">
              <Icon name={menu.icon} size={19} className="text-ink-500" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold">{menu.label}</span>
              </span>
              {menu.action === 'install' && canInstall && <Badge className="bg-brand-50 text-brand-600">설치 가능</Badge>}
              <Icon name="chevron-right" size={17} className="text-ink-300" />
            </button>
          </li>
        ))}
      </ul>
      </CardSection>

      {import.meta.env.DEV && (
        <>
          <Divider />
          <DevErrorSimulator />
        </>
      )}

      {/* 계정 삭제 */}
      {isLoggedIn && (
        <div className="px-5 pt-4">
          {confirmWithdraw ? (
            <div className="rounded-2xl bg-coral-50 p-4">
              <p className="text-[13.5px] font-extrabold text-coral-600">정말 탈퇴할까요?</p>
              <p className="mt-1 text-[12px] leading-relaxed text-ink-700">
                계정과 담은 곳, 알림, 저장 목록이 바로 삭제되고 되돌릴 수 없어요. 만든 일정의 공유 링크는 남아요.
              </p>
              <div className="mt-3 flex gap-2">
                <Button variant="outline" size="md" onClick={() => setConfirmWithdraw(false)} disabled={busy}>
                  취소
                </Button>
                <button type="button" onClick={handleWithdraw} disabled={busy} className="pressable h-11 rounded-[12px] bg-coral-500 px-4 text-[14px] font-bold text-white disabled:opacity-60">
                  {busy ? '삭제 중…' : '탈퇴하고 삭제'}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmWithdraw(true)} className="pressable text-[12px] font-semibold text-ink-300 underline-offset-2 hover:underline">
              회원 탈퇴
            </button>
          )}
        </div>
      )}

      <p className="px-5 pt-6 text-[11px] leading-relaxed text-ink-300">
        출처: ⓒ한국관광공사
      </p>

      {/* 누른 시군에서 다녀온 곳 — 한 곳을 누르면 같은 시트에서 날짜·별점·메모를 고친다 */}
      <Sheet
        open={Boolean(visitCity)}
        onClose={() => setVisitCity(null)}
        title={visitEdit ? placeTitle(visitEdit.name) : visitCity ? `${visitCity} ${cityVisits.length}곳` : ''}
      >
        {visitEdit ? (
          <>
            <button type="button" onClick={() => setVisitEdit(null)} className="pressable flex items-center gap-1 px-5 pb-1 text-[13px] font-bold text-brand-600">
              <Icon name="chevron-left" size={16} />
              {visitCity} 목록
            </button>
            <VisitForm
              key={visitEdit.placeId}
              current={visitEdit}
              busy={visitBusy}
              onSave={async (rating, note, visitedOn) => {
                setVisitBusy(true)
                try {
                  await visits.save({ placeId: visitEdit.placeId, visitedOn, rating, note })
                  toast('고쳤어요', 'success')
                  setVisitEdit(null)
                } catch {
                  toast('고치지 못했어요. 잠시 후 다시 시도해 주세요.', 'warn')
                } finally {
                  setVisitBusy(false)
                }
              }}
              onRemove={async () => {
                setVisitBusy(true)
                try {
                  await visits.remove(visitEdit.placeId)
                  toast('기록을 지웠어요', 'remove')
                  setVisitEdit(null)
                  if (cityVisits.length <= 1) setVisitCity(null)
                } catch {
                  toast('지우지 못했어요. 잠시 후 다시 시도해 주세요.', 'warn')
                } finally {
                  setVisitBusy(false)
                }
              }}
            />
          </>
        ) : (
          <ul className="max-h-[60vh] divide-y divide-ink-100 overflow-y-auto px-5 pb-6">
            {cityVisits.map((v) => (
              <li key={v.placeId}>
                <button type="button" onClick={() => setVisitEdit(v)} className="pressable flex w-full items-center gap-2 py-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-1.5">
                      <span className="min-w-0 truncate text-[14px] font-bold text-ink-900">{placeTitle(v.name)}</span>
                      {v.rating ? <span className="shrink-0 text-[12.5px] font-bold text-amber-600">★{v.rating}</span> : null}
                    </span>
                    <span className="mt-0.5 block text-[12px] tabular-nums text-ink-500">
                      {v.visitedOn ? v.visitedOn.replace(/-/g, '.') : '날짜 없음'}
                    </span>
                    {v.note && <span className="mt-0.5 block truncate text-[12.5px] text-ink-700">{v.note}</span>}
                  </span>
                  <Icon name="chevron-right" size={16} className="shrink-0 text-ink-300" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </div>
  )
}
