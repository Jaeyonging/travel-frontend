import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { isFullscreenRoute } from './navigation'

/**
 * 화면 하단 고정 액션바 — 모든 화면이 같은 규칙을 따릅니다.
 * 탭이 보이는 화면: 탭바 바로 위에 붙음(사이 틈 없음). 탭이 숨는 몰입형 화면: 맨 아래(안전영역 포함).
 */
export default function ActionBar({ children, className }: { children: ReactNode; className?: string }) {
  const { pathname } = useLocation()
  const fullscreen = isFullscreenRoute(pathname)
  return (
    <div
      className={cn(
        'sticky z-30 flex gap-2 border-t border-ink-100 bg-white/95 px-5 py-3 backdrop-blur',
        // 탭 없는 화면: 바닥에 붙되 버튼 아래 여백은 안전영역(홈 인디케이터·제스처 바) + 12px, 안전영역이 0이어도 최소 24px
        fullscreen ? 'bottom-0 pb-[calc(max(var(--safe-b),0.75rem)+0.75rem)]' : 'bottom-[calc(var(--tab-h)+var(--safe-b))]',
        className,
      )}
    >
      {children}
    </div>
  )
}
