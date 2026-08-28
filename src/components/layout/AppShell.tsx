import { Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary, OfflineBanner } from '@/components/feedback'
import { useCandidates } from '@/store'
import { cn } from '@/lib/cn'
import BottomTabBar from './BottomTabBar'
import PageTransition from './PageTransition'
import { isFullscreenRoute } from './navigation'
import AnalysisBanner from '@/features/sns/components/AnalysisBanner'

/**
 * 앱 셸 — 데스크톱에서도 480px 모바일 앱 화면으로 중앙 정렬됩니다.
 * 라우트마다 ErrorBoundary를 두어 한 화면의 오류가 앱 전체를 죽이지 않게 합니다.
 */
export default function AppShell() {
  const { pathname } = useLocation()
  const { candidateIds } = useCandidates()
  const fullscreen = isFullscreenRoute(pathname)

  return (
    <div className="flex min-h-dvh justify-center bg-ink-100">
      <div className="relative flex w-full max-w-[480px] flex-col bg-paper lg:shadow-app">
        {/* 종이 결 — 화면 전체에 아주 옅게 깔려 평평한 느낌을 덜어냅니다 */}
        <div aria-hidden className="grain pointer-events-none fixed inset-0 z-[35]" />
        <OfflineBanner />
        <AnalysisBanner />

        <PageTransition
          pathname={pathname}
          className={cn('flex-1', fullscreen ? 'pb-6' : 'pb-[calc(68px+env(safe-area-inset-bottom,0px))]')}
        >
          <main id="main">
            <ErrorBoundary resetKey={pathname}>
              <Outlet />
            </ErrorBoundary>
          </main>
        </PageTransition>

        <BottomTabBar hidden={fullscreen} savedCount={candidateIds.length} />
      </div>
    </div>
  )
}
