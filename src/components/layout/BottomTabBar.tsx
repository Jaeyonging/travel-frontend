import { NavLink } from 'react-router-dom'
import Icon from '@/components/icon'
import { cn } from '@/lib/cn'
import { TABS, type TabItem } from './navigation'

export interface BottomTabBarProps {
  hidden?: boolean
  savedCount?: number
}

export default function BottomTabBar({ hidden = false, savedCount = 0 }: BottomTabBarProps) {
  return (
    /*
     * 흰 바탕은 nav 자체에 칠합니다.
     * 안쪽 요소에 칠하면 pb-safe(안드로이드 제스처 바 영역)만큼이 투명하게 남아서
     * 탭바가 화면 바닥에서 조금 떠 있는 것처럼 보입니다.
     */
    <nav
      className={cn(
        'fixed bottom-0 z-40 w-full max-w-[480px] border-t border-ink-200/70 bg-white pb-safe shadow-[0_-10px_28px_-18px_rgba(60,52,34,.8)] transition-transform duration-300 ease-spring',
        hidden ? 'pointer-events-none translate-y-[130%]' : 'translate-y-0',
      )}
      aria-hidden={hidden}
    >
      <div className="relative">
        <div className="relative flex h-[68px] items-stretch">
          {TABS.map((tab) =>
            tab.primary ? (
              <PrimaryTab key={tab.to} tab={tab} />
            ) : (
              <SideTab
                key={tab.to}
                tab={tab}
                badge={tab.to === '/saved' ? savedCount : 0}
              />
            ),
          )}
        </div>
      </div>
    </nav>
  )
}

/** 가운데 강조 탭 (홈) */
function PrimaryTab({ tab }: { tab: TabItem }) {
  return (
    <NavLink
      to={tab.to}
      end
      className="relative flex flex-1 flex-col items-center justify-center gap-[3px]"
    >
      {({ isActive }) => (
        <>
          <span
            key={isActive ? 'on' : 'off'}
            className={cn(
              'pressable-sm relative grid h-9 w-9 place-items-center rounded-xl transition-colors duration-200',
              isActive ? 'bg-brand-500 text-white shadow-glow' : 'text-ink-300',
            )}
          >
            <Icon name={tab.icon} size={22} strokeWidth={2.1} />
          </span>
          <span
            className={cn(
              'relative text-[9.5px] transition-colors duration-200',
              isActive ? 'font-bold text-brand-600' : 'font-semibold text-ink-300',
            )}
          >
            {tab.label}
          </span>
        </>
      )}
    </NavLink>
  )
}

/** 좌우 일반 탭 */
function SideTab({ tab, badge }: { tab: TabItem; badge: number }) {
  return (
    <NavLink
      to={tab.to}
      className={({ isActive }) =>
        cn(
          'pressable-sm relative flex flex-1 flex-col items-center justify-center gap-[3px] transition-colors duration-200',
          isActive ? 'text-brand-600' : 'text-ink-300',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            aria-hidden
            className={cn(
              'absolute inset-x-5 top-0 h-[2px] origin-center rounded-b bg-brand-500 transition-transform duration-300 ease-spring',
              isActive ? 'scale-x-100' : 'scale-x-0',
            )}
          />
          <span
            className={cn(
              'relative grid h-8 w-[52px] place-items-center transition-all duration-300 ease-spring',
              isActive ? 'text-brand-600' : '',
            )}
          >
            <span key={isActive ? 'on' : 'off'} className={cn(isActive && 'animate-tab-pop')}>
              <Icon name={tab.icon} size={21} strokeWidth={isActive ? 2.1 : 1.7} />
            </span>
            {badge > 0 && (
              <span
                key={badge}
                className="absolute right-2 top-0 grid h-[15px] min-w-[15px] animate-badge-pop place-items-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white ring-2 ring-paper"
              >
                {badge}
              </span>
            )}
          </span>
          <span
            className={cn(
              'text-[9.5px] transition-all duration-200',
              isActive ? 'font-extrabold' : 'font-semibold',
            )}
          >
            {tab.label}
          </span>
        </>
      )}
    </NavLink>
  )
}
