import { IconButton } from '@/components/ui'

/** 앱 아이콘과 같은 마크 — 둥근 녹색 바탕에 산·해 */
export function LogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#1b4d3c" />
      <circle cx="44" cy="22" r="6" fill="#e3bd7f" />
      <path d="M10 46 L26 24 L34 35 L40 28 L54 46 Z" fill="#ffffff" />
      <path d="M12 52 Q22 47 32 52 T52 52" stroke="#b0cbb9" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export interface HomeHeaderProps {
  onSearch: () => void
  onNotifications: () => void
  unreadCount?: number
}

/** 홈 전용 상단바 (로고 + 검색/알림) */
export default function HomeHeader({
  onSearch,
  onNotifications,
  unreadCount = 0,
}: HomeHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-ink-100 bg-white/92 px-5 backdrop-blur-md">
      <span className="flex items-center gap-1.5">
        <LogoMark className="h-7 w-7" />
        <span className="font-display text-[18px] font-extrabold tracking-tight">강원 플랜잇</span>
      </span>
      <div className="ml-auto flex items-center">
        <IconButton name="search" label="검색" onClick={onSearch} />
        <IconButton name="bell" label="알림" badge={unreadCount} onClick={onNotifications} />
      </div>
    </header>
  )
}
