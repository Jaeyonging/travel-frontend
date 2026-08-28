import type { ReactNode } from 'react'

/** 가로 스크롤 캐러셀 컨테이너 */
export default function HScroll({ children }: { children: ReactNode }) {
  return (
    // 카드 그림자가 잘리지 않도록 위아래 여백을 둡니다
    <div className="no-scrollbar flex gap-3 overflow-x-auto px-5 pb-4 pt-1.5">
      {children}
      <span className="w-1 shrink-0" aria-hidden="true" />
    </div>
  )
}
