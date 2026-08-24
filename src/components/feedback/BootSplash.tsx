import type { ReactNode } from 'react'
import { LogoMark } from '@/features/home/components/HomeHeader'

/**
 * 앱 첫 로딩/실패 화면 — 앱 셸 바깥에서 그려지므로 뷰포트 전체를 기준으로 가운데 정렬한다
 * (PC에서도 정중앙). 로고 + 이름 + 조용한 점 애니메이션.
 */
export default function BootSplash({ children }: { children?: ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-paper px-8 text-center">
      <div className="animate-fade-up">
        <LogoMark className="mx-auto h-16 w-16 drop-shadow-sm" />
        <p className="mt-4 font-display text-[22px] font-extrabold tracking-tight text-ink-900">강원 플랜잇</p>
        <p className="mt-1 text-[13px] text-ink-500">유튜브에서 본 강원도, 일정이 되는 곳</p>
      </div>
      {children ?? (
        <div className="mt-8 flex items-center gap-1.5" aria-label="불러오는 중">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-brand-500 animate-bounce"
              style={{ animationDelay: `${i * 0.15}s`, animationDuration: '1s' }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
