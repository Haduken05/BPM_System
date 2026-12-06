import { Navigate } from 'react-router-dom'
import ShellSkeleton from './ShellSkeleton'
import { useAuth } from '../lib/AuthContext'

// only logged in users can see the pages inside
export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()

  if (loading) return <ShellSkeleton />
  if (!session) return <Navigate to="/login" replace />
  return <>{children}</>
}
