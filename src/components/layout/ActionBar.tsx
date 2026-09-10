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
        fullscreen ? 'bottom-0 pb-safe' : 'bottom-[calc(var(--tab-h)+env(safe-area-inset-bottom,0px))]',
        className,
      )}
    >
      {children}
    </div>
  )
}
