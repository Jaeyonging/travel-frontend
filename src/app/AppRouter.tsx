import { lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '@/components/layout'
import HomePage from '@/pages/HomePage'

/*
 * 홈만 첫 번들에 넣고 나머지 화면은 따로 나눠 받는다 — 앱을 켤 때 읽고 해석할 JS 가 줄어든다.
 * 나눈 조각은 첫 화면이 뜬 뒤 한가할 때 미리 받아 두므로(prefetchPages) 탭을 눌렀을 때 기다리지 않는다.
 */
const loaders = {
  ChatPage: () => import('@/pages/ChatPage'),
  ExplorePage: () => import('@/pages/ExplorePage'),
  ExtractResultPage: () => import('@/pages/ExtractResultPage'),
  FestivalsPage: () => import('@/pages/FestivalsPage'),
  GuidePage: () => import('@/pages/GuidePage'),
  InsightsPage: () => import('@/pages/InsightsPage'),
  KakaoCallbackPage: () => import('@/pages/KakaoCallbackPage'),
  LinksPage: () => import('@/pages/LinksPage'),
  MyPage: () => import('@/pages/MyPage'),
  NotFoundPage: () => import('@/pages/NotFoundPage'),
  NotificationsPage: () => import('@/pages/NotificationsPage'),
  PlanNewPage: () => import('@/pages/PlanNewPage'),
  PlanResultPage: () => import('@/pages/PlanResultPage'),
  PrivacyPage: () => import('@/pages/PrivacyPage'),
  SavedPage: () => import('@/pages/SavedPage'),
  TripsPage: () => import('@/pages/TripsPage'),
}
const ChatPage = lazy(loaders.ChatPage)
const ExplorePage = lazy(loaders.ExplorePage)
const ExtractResultPage = lazy(loaders.ExtractResultPage)
const FestivalsPage = lazy(loaders.FestivalsPage)
const GuidePage = lazy(loaders.GuidePage)
const InsightsPage = lazy(loaders.InsightsPage)
const KakaoCallbackPage = lazy(loaders.KakaoCallbackPage)
const LinksPage = lazy(loaders.LinksPage)
const MyPage = lazy(loaders.MyPage)
const NotFoundPage = lazy(loaders.NotFoundPage)
const NotificationsPage = lazy(loaders.NotificationsPage)
const PlanNewPage = lazy(loaders.PlanNewPage)
const PlanResultPage = lazy(loaders.PlanResultPage)
const PrivacyPage = lazy(loaders.PrivacyPage)
const SavedPage = lazy(loaders.SavedPage)
const TripsPage = lazy(loaders.TripsPage)

function prefetchPages() {
  for (const load of Object.values(loaders)) void load().catch(() => { /* 오프라인 등 — 들어갈 때 다시 받는다 */ })
}
import { ROUTES } from './routes'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function AppRouter() {
  useEffect(() => {
    const idle = window.requestIdleCallback
    if (idle) {
      const id = idle(prefetchPages, { timeout: 4000 })
      return () => window.cancelIdleCallback(id)
    }
    const t = window.setTimeout(prefetchPages, 2500) // 사파리(구버전)에는 requestIdleCallback 이 없다
    return () => window.clearTimeout(t)
  }, [])
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<AppShell />}>
          <Route path={ROUTES.home} element={<HomePage />} />
          <Route path={ROUTES.explore} element={<ExplorePage />} />
          <Route path={ROUTES.saved} element={<SavedPage />} />
          <Route path={ROUTES.trips} element={<TripsPage />} />
          <Route path={ROUTES.my} element={<MyPage />} />
          <Route path={ROUTES.kakaoCallback} element={<KakaoCallbackPage />} />
          <Route path={ROUTES.notifications} element={<NotificationsPage />} />
          <Route path={ROUTES.festivals} element={<FestivalsPage />} />
          <Route path={ROUTES.insights} element={<InsightsPage />} />
          <Route path={ROUTES.guide} element={<GuidePage />} />
          <Route path={ROUTES.privacy} element={<PrivacyPage />} />
          <Route path={ROUTES.extractResult} element={<ExtractResultPage />} />
          <Route path={ROUTES.links} element={<LinksPage />} />
          <Route path={ROUTES.chat} element={<ChatPage />} />
          <Route path={ROUTES.planNew} element={<PlanNewPage />} />
          <Route path={ROUTES.planPattern} element={<PlanResultPage />} />
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Route>
      </Routes>
    </>
  )
}
