import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary, OfflineBanner } from '@/components/feedback'
import { useCandidates } from '@/store'
import { cn } from '@/lib/cn'
import BottomTabBar from './BottomTabBar'
import PageTransition from './PageTransition'
import { isFullscreenRoute } from './navigation'
import AnalysisBanner from '@/features/sns/components/AnalysisBanner'
import { useEdgeSwipeBack } from '@/hooks/useEdgeSwipeBack'
import { isNativeApp } from '@/lib/native'
import { useIsTabletWide } from '@/lib/tablet'

/**
 * 앱 셸 — 데스크톱에서도 480px 모바일 앱 화면으로 중앙 정렬됩니다.
 * 태블릿만 다르다: 왼쪽 세로 메뉴(--rail-w)만큼 비키고 본문 폭을 840px 까지 넓힌다.
 * 라우트마다 ErrorBoundary를 두어 한 화면의 오류가 앱 전체를 죽이지 않게 합니다.
 */
export default function AppShell() {
  const { pathname } = useLocation()
  const { candidateIds } = useCandidates()
  const fullscreen = isFullscreenRoute(pathname)
  // 가로로 든 태블릿의 일정 결과 화면은 두 칸(일정 + 지도)이라 본문 폭 제한을 푼다
  const split = useIsTabletWide() && /^\/plan\/(?!new$)[^/]+$/.test(pathname)
  // iOS 앱: 네이티브 뒤로 제스처 대신 웹에서 가장자리 스와이프를 받아 화면 부분만 뒤로 (탭바 고정)
  useEdgeSwipeBack(isNativeApp())

  return (
    <div className="flex min-h-dvh justify-center bg-parchment tablet:bg-paper tablet:pl-[var(--rail-w)]">
      <div className={cn('relative flex w-full max-w-[480px] flex-col bg-paper lg:shadow-app tablet:shadow-none', split ? 'tablet:max-w-none' : 'tablet:max-w-[840px]')}>
        <OfflineBanner />
        <AnalysisBanner />

        <PageTransition
          pathname={pathname}
          className={cn('flex-1', fullscreen ? 'pb-0' : 'pb-[calc(var(--tab-h)+var(--safe-b))]')}
        >
          <main id="main">
            <ErrorBoundary resetKey={pathname}>
              {/* 화면 조각을 아직 못 받았으면(첫 진입 직후) 잠깐 빈 화면 — 대개는 미리 받아 둬서 안 보인다 */}
              <Suspense fallback={<div className="min-h-[60dvh]" />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </main>
        </PageTransition>

        <BottomTabBar hidden={fullscreen} savedCount={candidateIds.length} />
      </div>
    </div>
  )
}
