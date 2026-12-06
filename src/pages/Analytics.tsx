import { useAuth } from '../lib/AuthContext'
import AnalyticsView from '../components/AnalyticsView'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import PageSkeleton from '../components/ui/Skeleton'

// admin only page
export default function Analytics() {
  const { role, profileStatus, reloadProfile } = useAuth()

  // still checking who you are: the skeleton of the page
  if (profileStatus === 'loading') return <PageSkeleton kind="analytics" title />

  // could not read the role: say so, and let the person try again
  if (profileStatus === 'error') {
    return (
      <div>
        <h1>Analytics & Sales</h1>
        <Card>
          <p>We could not check your access. Please check your connection and try again.</p>
          <Button onClick={reloadProfile}>Try Again</Button>
        </Card>
      </div>
    )
  }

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
