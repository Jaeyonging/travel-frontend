import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon, { type IconName } from '@/components/icon'
import { Badge, Button, Chip, Divider } from '@/components/ui'
import { TopBar } from '@/components/layout'
import { useToast } from '@/components/feedback'
import { useAuth } from '@/features/auth'
import { SnsContentRow } from '@/features/sns'
import DevErrorSimulator from '@/features/settings/DevErrorSimulator'
import { usePwaInstall } from '@/hooks'
import { formatDateRange, formatDday } from '@/lib/format'
import { COMPANION_OPTIONS, PACE_OPTIONS, TRANSPORT_OPTIONS, CATEGORY_META } from '@/lib/constants'
import { localDateString } from '@/store'
import type { Place } from '@/types'
import { useCandidates, useCatalog, useTrip } from '@/store'
import { ROUTES } from '@/app/routes'

type MenuAction = 'notifications' | 'install' | 'share' | 'privacy'
const MENU: { icon: IconName; label: string; sub?: string; action: MenuAction }[] = [
  { icon: 'bell', label: '알림', sub: '링크 분석이 끝나면 여기로 알려드려요', action: 'notifications' },
  { icon: 'pin', label: '홈 화면에 앱으로 추가', sub: '바로 열고, 담은 곳은 오프라인에서도', action: 'install' },
  { icon: 'share', label: '친구에게 앱 공유하기', action: 'share' },
  { icon: 'shield', label: '데이터 및 개인정보', sub: '원본 영상은 저장하지 않아요', action: 'privacy' },
]

const APP_URL = 'https://travel.jaeyonging.com/'

/** 앱 링크 공유: 기기 공유 시트가 있으면 그걸, 없으면 클립보드 복사 */
async function shareApp(): Promise<'shared' | 'copied' | 'failed'> {
  const data = { title: '강원 플랜잇', text: '유튜브 링크 하나로 강원도 여행 일정 만들기', url: APP_URL }
  if (navigator.share) {
    try {
      await navigator.share(data)
      return 'shared'
    } catch {
      /* 사용자가 취소 → 복사로 폴백하지 않음 */
      return 'failed'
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
function LoginCard() {
  const toast = useToast()
  const { kakaoReady, startKakaoLogin, loginGuest, expired } = useAuth()
  const [busy, setBusy] = useState(false)

  const handleKakao = () => {
    if (!startKakaoLogin()) {
      toast('카카오 로그인은 준비 중이에요. 게스트로 시작해 보세요.', 'warn')
    }
  }

  const handleGuest = async () => {
    setBusy(true)
    try {
      await loginGuest()
      toast('게스트로 시작했어요 · 24시간 동안 유지돼요', 'success')
    } catch {
      toast('로그인에 실패했어요. 잠시 후 다시 시도해 주세요.', 'warn')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="surface mx-5 my-4 overflow-hidden">
      {/* 숲색 표지 — 흰 카드만 쌓이지 않도록 여권 표지처럼 한 겹 얹습니다 */}
      <div className="topo-light relative bg-brand-500 px-5 pb-5 pt-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-brand-100 ring-1 ring-inset ring-white/20">
          <Icon name="bookmark" size={11} strokeWidth={2.4} />
          내 여행 보관함
        </span>
        <p className="mt-2.5 font-display text-[20px] font-extrabold leading-tight text-white">
          {expired ? '다시 로그인해 주세요' : '로그인하고 여행을 저장하세요'}
        </p>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-brand-100">
          지금 담은 곳과 일정은 이 기기에만 있어요. 로그인하면 계정에 보관돼 어느 기기에서든 이어서 볼 수 있어요.
        </p>
      </div>

      <div className="p-5">
      {expired && (
        <div className="mb-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5">
          <Icon name="alert" size={15} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="text-[12px] leading-relaxed text-amber-700">
            로그인이 만료돼 잠시 로그아웃됐어요. 기기에 있던 담은 곳과 일정은 그대로 두었고, 다시 로그인하면 계정 데이터와 합쳐요.
          </p>
        </div>
      )}
      <div className="space-y-2">
        <button
          type="button"
          onClick={handleKakao}
          className="pressable flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FEE500] text-[14px] font-extrabold text-ink-900"
        >
          카카오로 시작하기
          {!kakaoReady && <span className="text-[11px] font-bold text-ink-500">(준비 중)</span>}
        </button>
        <Button variant="outline" size="lg" full onClick={handleGuest} disabled={busy}>
          {busy ? '시작하는 중…' : '게스트로 둘러보기'}
        </Button>
      </div>
      </div>
    </div>
  )
}

export default function MyPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user, isLoggedIn, logout, withdraw } = useAuth()
  const { candidates } = useCandidates()
  const { snsContents, places } = useCatalog()
  const { getItinerary, savedTripIds, condition, setCondition } = useTrip()
  const { canInstall, installed, install } = usePwaInstall()
  const [confirmWithdraw, setConfirmWithdraw] = useState(false)
  const [busy, setBusy] = useState(false)

  // 일정: 다가오는 것 중 가장 가까운 것, 다녀온 것 수
  const today = localDateString(new Date())
  const trips = savedTripIds.map((id) => getItinerary(id)).filter((t): t is NonNullable<typeof t> => Boolean(t))
  const upcoming = trips.filter((t) => (t.endDate || t.startDate) >= today).sort((a, b) => a.startDate.localeCompare(b.startDate))
  const pastCount = trips.length - upcoming.length
  const next = upcoming[0]

  // 담은 곳으로 본 내 취향: 많이 담은 도시, 분류 비율
  const cityCounts = Object.entries(
    candidates.reduce<Record<string, number>>((m, p) => ((m[p.city] = (m[p.city] || 0) + 1), m), {}),
  ).sort((a, b) => b[1] - a[1])
  const categoryCounts = Object.entries(
    candidates.reduce<Record<string, number>>((m, p) => ((m[p.category] = (m[p.category] || 0) + 1), m), {}),
  ).sort((a, b) => b[1] - a[1])
  const topCity = cityCounts[0]?.[0]
  const regionOfCity = (city: string) => places.find((p) => p.city === city)?.regionId

  const handleInstall = async () => {
    if (installed) return toast('이미 앱으로 설치돼 있어요', 'default')
    const outcome = await install()
    if (outcome === 'unavailable') toast('브라우저 메뉴에서 "홈 화면에 추가"를 눌러 설치할 수 있어요', 'default')
  }
  const handleMenu = async (action: MenuAction) => {
    if (action === 'notifications') return navigate(ROUTES.notifications)
    if (action === 'privacy') return navigate(ROUTES.privacy)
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
              <Badge className="bg-ink-50 text-ink-500">{user.isGuest ? '게스트' : '카카오'}</Badge>
            </div>
            <p className="mt-0.5 text-[12px] text-ink-500">
              {user.isGuest ? '게스트는 24시간 뒤 사라져요. 카카오로 연결하면 계속 보관돼요' : '담은 곳과 일정이 계정에 저장돼 다른 기기에서도 이어져요'}
            </p>
          </div>
          <button type="button" onClick={handleLogout} className="pressable shrink-0 rounded-lg px-2 py-1.5 text-[12px] font-bold text-ink-500">
            로그아웃
          </button>
        </div>
      ) : (
        <LoginCard />
      )}

      {/* 다음 여행 */}
      <section className="px-5 pb-1 pt-3">
        {next ? (
          <button
            type="button"
            onClick={() => navigate(ROUTES.plan(next.id))}
            className="pressable flex w-full items-center gap-3 rounded-2xl bg-brand-500 p-4 text-left text-paper"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-paper/70">다음 여행 · {formatDday(next.startDate)}</p>
              <p className="mt-0.5 truncate text-[16px] font-extrabold">{next.title}</p>
              <p className="mt-0.5 text-[12px] text-paper/80">
                {formatDateRange(next.startDate, next.endDate)} · {next.summary.totalPlaces}곳
              </p>
            </div>
            <Icon name="chevron-right" size={20} className="shrink-0 text-paper/70" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate(candidates.length >= 2 ? ROUTES.planNew : ROUTES.home)}
            className="pressable flex w-full items-center gap-3 rounded-2xl border border-dashed border-brand-200 bg-brand-50 p-4 text-left"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-500 text-paper">
              <Icon name="sparkle" size={18} strokeWidth={2.1} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-extrabold text-brand-600">다음 여행이 아직 없어요</p>
              <p className="mt-0.5 text-[12px] text-ink-500">
                {candidates.length >= 2 ? `담아둔 ${candidates.length}곳으로 지금 일정을 만들 수 있어요` : '링크를 붙여넣어 장소를 담는 것부터 시작해요'}
              </p>
            </div>
            <Icon name="chevron-right" size={18} className="text-brand-400" />
          </button>
        )}
      </section>

      {/* 현황 */}
      <section className="px-5 py-4">
        <div className="surface grid grid-cols-4 divide-x divide-ink-100 py-4">
          {[
            { label: '담은 곳', value: candidates.length, to: ROUTES.saved },
            { label: '분석한 링크', value: snsContents.length, to: ROUTES.home },
            { label: '다가오는 여행', value: upcoming.length, to: ROUTES.trips },
            { label: '다녀온 여행', value: pastCount, to: ROUTES.trips },
          ].map((s) => (
            <button key={s.label} type="button" onClick={() => navigate(s.to)} className="pressable px-1 text-center">
              <p className="font-display text-[20px] font-extrabold leading-none text-ink-900">{s.value}</p>
              <p className="mt-1.5 text-[10.5px] font-semibold text-ink-500">{s.label}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 내 취향 (담은 곳이 있을 때만) */}
      {candidates.length > 0 && (
        <section className="px-5 pb-4">
          <div className="surface p-4">
          <h2 className="text-[15px] font-extrabold tracking-tight">담은 곳으로 본 내 취향</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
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
          {topCity && (
            <p className="mt-2 text-[12px] text-ink-500">
              {topCity}를 가장 많이 담았어요. 눌러서 {topCity} 근처를 더 둘러보세요.
            </p>
          )}
          </div>
        </section>
      )}

      {/* 기본 여행 설정 */}
      <section className="px-5 pb-4">
        <div className="surface p-4">
        <h2 className="text-[15px] font-extrabold tracking-tight">기본 여행 설정</h2>
        <p className="mt-1 text-[12px] text-ink-500">일정 만들기에 미리 채워져요. 로그인하면 계정에 저장돼요.</p>
        <div className="mt-3 space-y-3">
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
            <div className="flex gap-1.5">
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
        </div>
      </section>

      {/* 최근 분석한 링크 */}
      {snsContents.length > 0 && (
        <section className="px-5 pb-4">
          <div className="surface p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-extrabold tracking-tight">최근 분석한 링크</h2>
            <button type="button" onClick={() => navigate(ROUTES.home)} className="pressable text-[12.5px] font-semibold text-brand-600">
              새 링크
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {snsContents.slice(0, 3).map((content) => (
              <SnsContentRow
                key={content.id}
                content={content}
                subline={`장소 ${content.extractedPlaceIds.length}곳`}
                onClick={() => navigate(ROUTES.extractResult, { state: { url: content.url } })}
              />
            ))}
          </div>
          </div>
        </section>
      )}

      {/* 설정 */}
      <ul className="surface mx-5 divide-y divide-ink-100 py-1">
        {MENU.filter((m) => m.action !== 'install' || !installed).map((menu) => (
          <li key={menu.label}>
            <button type="button" onClick={() => handleMenu(menu.action)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-ink-50 active:bg-ink-100">
              <Icon name={menu.icon} size={19} className="text-ink-500" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold">{menu.label}</span>
                {menu.sub && <span className="block text-[11.5px] text-ink-300">{menu.sub}</span>}
              </span>
              {menu.action === 'install' && canInstall && <Badge className="bg-brand-50 text-brand-600">설치 가능</Badge>}
              <Icon name="chevron-right" size={17} className="text-ink-300" />
            </button>
          </li>
        ))}
      </ul>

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
        장소·축제 정보는 한국관광공사 공공데이터를 매일 갱신합니다.
      </p>
    </div>
  )
}
