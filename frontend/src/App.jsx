import AppRoutes from './routes/AppRoutes'
import { ErrorBoundary } from './components/ui'

export default function App() {
  return (
    <ErrorBoundary>
      <AppRoutes />
    </ErrorBoundary>
  )
}
