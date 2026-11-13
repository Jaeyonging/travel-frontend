import { useEffect, useState } from 'react'
import { IconButton } from '@/components/ui'
import { cn } from '@/lib/cn'

/** 마크 — 민트 바탕에 흰 능선과 해 */
export function LogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="20" fill="#00a388" />
      <circle cx="44" cy="22" r="6.5" fill="#ffffff" />
      <path d="M9 47 L26 23 L35 36 L41 29 L55 47 Z" fill="#ffffff" />
    </svg>
  )
}

export interface HomeHeaderProps {
  onSearch: () => void
  onNotifications: () => void
  unreadCount?: number
}

/**
 * 홈 전용 상단바 (로고 + 검색/알림).
 * 맨 위에서는 표지 사진 위에 투명하게 얹히고(흰 글자), 조금 내리면 바탕색 유리 바로 바뀐다.
 */
export default function HomeHeader({ onSearch, onNotifications, unreadCount = 0 }: HomeHeaderProps) {
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 150)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-14 items-center gap-2 px-5 transition-colors duration-300',
        solid ? 'glass-bar text-ink-900' : 'bg-transparent text-white [&_button]:text-white',
      )}
    >
      <span className="flex items-center gap-2">
        <LogoMark className="h-7 w-7" />
        <span className="text-[17.5px] font-extrabold tracking-[-0.03em]">강원 플랜잇</span>
      </span>
      <div className="ml-auto flex items-center">
        <IconButton name="search" label="검색" onClick={onSearch} />
        <IconButton name="bell" label="알림" badge={unreadCount} onClick={onNotifications} />
      </div>
    </header>
  )
}
