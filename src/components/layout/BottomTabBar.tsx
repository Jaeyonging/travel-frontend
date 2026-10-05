import { NavLink } from 'react-router-dom'
import Icon from '@/components/icon'
import { cn } from '@/lib/cn'
import { TABS, type TabItem } from './navigation'

export interface BottomTabBarProps {
  hidden?: boolean
  savedCount?: number
}

/**
 * 하단 탭바 — 지금 있는 탭만 가로로 늘어나며 숲색 알약이 됩니다.
 *
 * 예전엔 활성 표시가 두 가지 언어로 섞여 있었습니다. 좌우 탭은 위쪽에 초록 선이 그어지고,
 * 가운데 홈만 초록 사각형이 켜졌습니다. 어느 쪽도 눈에 잘 안 들어왔고 규칙도 달랐습니다.
 * 지금은 다섯 탭이 같은 규칙을 따르고, 알약이 탭 사이를 미끄러지며 위치를 알려줍니다.
 */
export default function BottomTabBar({ hidden = false, savedCount = 0 }: BottomTabBarProps) {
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
        'fixed bottom-0 z-40 w-full max-w-[480px] border-t border-ink-200/70 bg-white pb-safe shadow-[0_-8px_20px_-16px_rgba(20,21,23,.6)] will-change-transform',
        instant ? 'transition-none' : 'transition-[transform,visibility] duration-300 ease-spring',
        // 숨길 땐 transform 만 바꾸지 않고 visibility 도 끈다(전환이 끝난 뒤 적용). iOS WKWebView 가 fixed 요소의 transform 전환을
        // 화면에 반영하지 않아 탭바가 결과 화면 위에 그대로 남던 문제(두 번째 진입부터). visibility 변경은 레이어를 새로 그리게 한다
        hidden ? 'pointer-events-none invisible translate-y-[130%]' : 'visible translate-y-0',
      )}
      aria-hidden={hidden}
    >
      <div className="flex h-[var(--tab-h)] items-center gap-1 px-2">
        {TABS.map((tab) => (
          <Tab key={tab.to} tab={tab} badge={tab.to === '/saved' ? savedCount : 0} />
        ))}
      </div>
    </nav>
  )
}

function Tab({ tab, badge }: { tab: TabItem; badge: number }) {
  return (
    <NavLink
      to={tab.to}
      // 홈('/')은 end 를 줘야 다른 화면에서도 켜진 것으로 잡히지 않습니다
      end={tab.to === '/'}
      aria-label={tab.label}
      className={({ isActive }) =>
        cn(
          /*
           * 켜진 탭은 flex-none 이라 폭이 내용에 딱 맞습니다.
           * 비율(flex-[2.1])로 늘리면 'MY'처럼 짧은 라벨일 때 알약 안이 휑하게 남습니다.
           * 폭은 아래 라벨의 max-width 가 늘어나면서 따라 커지고, 나머지 탭이 그만큼 줄어듭니다.
           */
          'pressable-sm relative flex h-10 items-center justify-center gap-1.5 overflow-hidden rounded-full px-3 transition-all duration-300 ease-spring',
          isActive ? 'flex-none bg-brand-500 text-white' : 'flex-1 text-ink-500 active:bg-ink-50',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className="relative shrink-0">
            <span key={isActive ? 'on' : 'off'} className={cn('block', isActive && 'animate-tab-pop')}>
              <Icon name={tab.icon} size={20} strokeWidth={isActive ? 2.2 : 1.9} />
            </span>
            {/* 켜진 탭에는 개수를 붙이지 않습니다. 그 화면을 보고 있으니 알려줄 필요가 없고,
                알약 안에서 라벨과 부딪혀 둘 다 안 읽혔습니다 */}
            {badge > 0 && !isActive && (
              <span
                key={badge}
                className="absolute -right-1.5 -top-1 grid h-[15px] min-w-[15px] animate-badge-pop place-items-center rounded-full bg-brand-500 px-1 text-[9px] font-bold tabular-nums text-white ring-2 ring-white"
              >
                {badge}
              </span>
            )}
          </span>
          {/*
           * 라벨은 항상 DOM에 두고 폭만 접습니다.
           * 껐다 켜면 글자가 툭 나타나서 알약이 늘어나는 움직임과 따로 놀았습니다.
           */}
          <span
            className={cn(
              'overflow-hidden whitespace-nowrap text-[12.5px] font-extrabold transition-all duration-300 ease-spring',
              isActive ? 'max-w-[90px] opacity-100' : 'max-w-0 opacity-0',
            )}
          >
            {tab.label}
          </span>
        </>
      )}
    </NavLink>
  )
}
