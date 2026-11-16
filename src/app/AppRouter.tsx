import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '@/components/layout'
import {
  ChatPage,
  ExplorePage,
  ExtractResultPage,
  FestivalsPage,
  GuidePage,
  HomePage,
  InsightsPage,
  KakaoCallbackPage,
  LinksPage,
  MyPage,
  NotFoundPage,
  NotificationsPage,
  PlanNewPage,
  PlanResultPage,
  PrivacyPage,
  SavedPage,
  TripsPage,
} from '@/pages'
import { ROUTES } from './routes'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function AppRouter() {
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
