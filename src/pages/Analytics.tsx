import { useAuth } from '../lib/AuthContext'
import AnalyticsView from '../components/AnalyticsView'

// admin only page
export default function Analytics() {
  const { role } = useAuth()

  if (role === null) return <p>Checking access...</p>

  if (role !== 'admin') {
    return (
      <div className="box">
        <h1>Analytics & Sales</h1>
        <p>This page is only for admins.</p>
      </div>
    )
  }

  return (
    <div>
      <h1>Analytics & Sales</h1>
      <AnalyticsView />
    </div>
  )
}
