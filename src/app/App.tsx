import AppProviders from './AppProviders'
import AppRouter from './AppRouter'
import ForceUpdateGate from '@/features/app-update/ForceUpdateGate'

export default function App() {
  return (
    <AppProviders>
      <AppRouter />
      <ForceUpdateGate />
    </AppProviders>
  )
}
