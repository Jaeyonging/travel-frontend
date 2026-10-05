import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { ErrorBoundary, ToastProvider } from '@/components/feedback'
import { AuthProvider } from '@/features/auth'
import { AppStoreProvider } from '@/store'
import { AnalysisJobsProvider } from '@/features/sns/analysisJobs'
import PushRegistrar from '@/features/push/PushRegistrar'
import { PushPrimerProvider } from '@/features/push/PushPrimer'

/** 앱 전역 Provider 구성 — 최상단 ErrorBoundary가 마지막 방어선입니다. */
export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PushRegistrar />
        <AppStoreProvider>
          <ToastProvider>
            <PushPrimerProvider>
              <AnalysisJobsProvider>
                <BrowserRouter>{children}</BrowserRouter>
              </AnalysisJobsProvider>
            </PushPrimerProvider>
          </ToastProvider>
        </AppStoreProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
