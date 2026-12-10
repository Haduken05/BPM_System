import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'

export default function EasterEggGate({ children }: { children: ReactNode }) {
  const location = useLocation()
  const found = (location.state as { egg?: boolean } | null)?.egg === true
  return found ? <>{children}</> : <Navigate to="/orders" replace />
}
