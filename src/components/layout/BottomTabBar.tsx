import { NavLink, useLocation } from 'react-router-dom'
import Icon from '@/components/icon'
import { cn } from '@/lib/cn'
import { useIsTablet } from '@/lib/tablet'
import { TABS, isTabActive, type TabItem } from './navigation'

export interface BottomTabBarProps {
  hidden?: boolean
  savedCount?: number
}

/**
 * 하단 탭바 — 네 탭이 같은 폭, 아이콘 위 라벨 아래. '내 여행'에는 담은 곳 개수가 붙는다.
 * 켜진 탭은 민트색 아이콘 + 굵은 라벨로 알린다 (알약·채움 없음).
 * 태블릿에서는 같은 탭이 화면 왼쪽 세로 메뉴로 서고, 몰입형 화면에서도 숨지 않는다(세로 공간을 안 먹는다).
 */
export default function BottomTabBar({ hidden: hiddenProp = false, savedCount = 0 }: BottomTabBarProps) {
  const hidden = useIsTablet() ? false : hiddenProp
  // iOS 앱(WKWebView)은 고정 요소의 transform 전환을 그리지 못해 300ms 동안 탭바가 그대로 보이다가 툭 사라진다.
  // 거기서는 전환 없이 바로 감추고 바로 보인다 (브라우저·안드로이드는 미끄러지는 전환 유지)
  const instant = typeof window !== 'undefined' && Boolean(window.KangwonNative)
  return (
    /*
     * 흰 바탕은 nav 자체에 칠합니다.
     * 안쪽 요소에 칠하면 pb-safe(안드로이드 제스처 바 영역)만큼이 투명하게 남아서
     * 탭바가 화면 바닥에서 조금 떠 있는 것처럼 보입니다.
     */
    <nav
      className={cn(
        'fixed bottom-0 z-40 w-full max-w-[480px] border-t border-ink-200 bg-white pb-safe will-change-transform',
        instant ? 'transition-none' : 'transition-[transform,visibility] duration-300 ease-spring',
        // 숨길 땐 transform 만 바꾸지 않고 visibility 도 끈다(전환이 끝난 뒤 적용). iOS WKWebView 가 fixed 요소의 transform 전환을
        // 화면에 반영하지 않아 탭바가 결과 화면 위에 그대로 남던 문제(두 번째 진입부터). visibility 변경은 레이어를 새로 그리게 한다
        hidden ? 'pointer-events-none invisible translate-y-[130%]' : 'visible translate-y-0',
        'tablet:left-0 tablet:top-0 tablet:w-[var(--rail-w)] tablet:max-w-none tablet:border-r tablet:border-t-0 tablet:pb-0 tablet:pl-[env(safe-area-inset-left,0px)] tablet:transition-none',
      )}
      aria-hidden={hidden}
    >
      <div className="flex h-[var(--tab-h)] items-stretch tablet:h-full tablet:flex-col tablet:justify-center tablet:gap-1.5">
        {/* 가운데에 AI챗봇 — 탭이 아니라 대화 화면(/chat)을 여는 버튼이라 테두리에 빛이 돈다 */}
        {TABS.slice(0, 2).map((tab) => (
          <Tab key={tab.to} tab={tab} badge={0} />
        ))}
        <ChatButton />
        {TABS.slice(2).map((tab) => (
          <Tab key={tab.to} tab={tab} badge={tab.to === '/trips' ? savedCount : 0} />
        ))}
      </div>
    </nav>
  )
}

/** AI챗봇 버튼 — 알약 테두리를 따라 빛이 반시계 방향으로 돈다 (.ai-ring, index.css) */
function ChatButton() {
  return (
    <NavLink
      to="/chat"
      className="pressable-sm flex flex-1 flex-col items-center justify-center gap-[3px] text-brand-700 tablet:flex-none tablet:gap-1.5 tablet:py-3.5"
    >
      <span className="ai-ring">
        <span className="ai-ring-core">
          <Icon name="chat" size={18} strokeWidth={2.1} />
        </span>
      </span>
      <span className="text-[11px] font-extrabold leading-none">AI챗봇</span>
    </NavLink>
  )
}

function Tab({ tab, badge }: { tab: TabItem; badge: number }) {
  // '내 여행'은 하위 화면(/saved, /links)에서도 켜져야 해서 NavLink 의 판정 대신 직접 본다
  const { pathname } = useLocation()
  const isActive = isTabActive(tab, pathname)
  return (
    <NavLink
      to={tab.to}
      end
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'pressable-sm relative flex flex-1 flex-col items-center justify-center gap-[3px] transition-colors duration-200 tablet:flex-none tablet:gap-1.5 tablet:py-3.5',
        isActive ? 'text-brand-600' : 'text-ink-500',
      )}
    >
      {(
        <>
          <span className="relative">
            <span key={isActive ? 'on' : 'off'} className={cn('block', isActive && 'animate-tab-pop')}>
              <Icon name={tab.icon} size={21} strokeWidth={isActive ? 2.1 : 1.7} />
            </span>
            {badge > 0 && !isActive && (
              <span
                key={badge}
                className="absolute -right-2 -top-1 grid h-[15px] min-w-[15px] animate-badge-pop place-items-center rounded-full bg-brand-600 px-1 text-[9px] font-bold tabular-nums text-white ring-2 ring-white"
              >
                {badge}
              </span>
            )}
          </span>
          <span className={cn('text-[11px] leading-none', isActive ? 'font-extrabold' : 'font-semibold')}>
            {tab.label}
          </span>
        </>
      )}
    </NavLink>
  )
}
