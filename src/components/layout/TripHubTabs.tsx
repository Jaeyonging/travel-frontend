import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { localDateString, useCandidates, useCatalog, useTrip } from '@/store'

/**
 * '내 여행' 탭의 머리 — 큰 제목 + 세 화면을 오가는 칸.
 * 일정(/trips) · 담은 곳(/saved) · 링크(/links) 가 각자 주소를 유지한 채 한 탭처럼 보이게 한다.
 */
export default function TripHubTabs() {
  const { pathname } = useLocation()
  const { candidateIds } = useCandidates()
  const { snsContents } = useCatalog()
  const { getItinerary, savedTripIds } = useTrip()

  const today = localDateString(new Date())
  const upcoming = savedTripIds
    .map((id) => getItinerary(id))
    .filter((t) => t && (t.endDate || t.startDate) >= today).length

  const items = [
    { to: '/trips', label: '일정', count: upcoming },
    { to: '/saved', label: '담은 곳', count: candidateIds.length },
    { to: '/links', label: '링크', count: snsContents.length },
  ]

  return (
    <>
      <div className="px-5 pt-6">
        <h1 className="text-[26px] leading-tight text-ink-900">내 여행</h1>
      </div>
      <nav className="glass-bar sticky top-0 z-30 px-5 py-3" aria-label="내 여행">
        <div className="grid grid-cols-3 rounded-full bg-ink-100 p-1">
          {items.map((item) => {
            const active = pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                replace
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'pressable flex h-10 items-center justify-center gap-1.5 rounded-full text-[13.5px] font-extrabold transition-colors duration-200',
                  active ? 'bg-white text-ink-900 shadow-card' : 'text-ink-500',
                )}
              >
                {item.label}
                {item.count > 0 && (
                  <span className={cn('text-[12px] tabular-nums', active ? 'text-brand-600' : 'text-ink-300')}>{item.count}</span>
                )}
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}
