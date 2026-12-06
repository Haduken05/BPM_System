import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import CycleStatus from './CycleStatus'
import CyclePrompt from './CyclePrompt'
import Badge from './ui/Badge'
import Card from './ui/Card'
import IconButton from './ui/IconButton'

const ADMIN_PILL_LINK = 'https://q.me-qr.com/4sfiez0u'

// sidebar links
const NAV = [
  { to: '/orders', label: 'Orders' },
  { to: '/customers', label: 'Customer Profiles' },
  { to: '/harvest', label: 'Harvest Log' },
  { to: '/stock', label: 'Stock' },
  { to: '/analytics', label: 'Analytics & Sales', adminOnly: true },
  { to: '/vegetables', label: 'Vegetables Settings' },
  { to: '/settings', label: 'Settings' },
]

export default function Layout() {
  const { session, role, displayName, signOut } = useAuth()

  return (
    <div className="layout">
      <aside className="sidebar">
        <h2>Suki Prototype</h2>
        <NavLink to="/orders/new" className="new-order">
          + New Order
        </NavLink>
        <nav>
          {NAV.filter((n) => !n.adminOnly || role === 'admin').map((n) => (
            <div key={n.to}>
              <NavLink to={n.to} end={n.to === '/orders'}>
                {n.label}
              </NavLink>
            </div>
          ))}
        </nav>

        {/* who is logged in: name, role, logout */}
        <Card className="account" title={session?.user.email}>
          <div className="account-info">
            <strong>{displayName}</strong>
            {role && (
              <span
                onClick={() => {
                  if (role === 'admin' && ADMIN_PILL_LINK) window.open(ADMIN_PILL_LINK, '_blank', 'noopener,noreferrer')
                }}
              >
                <Badge kind={'role-' + role}>{role === 'admin' ? 'Admin' : 'Staff'}</Badge>
              </span>
            )}
          </div>
          <IconButton icon="logout" label="Log out" onClick={signOut} />
        </Card>

        {/* current cycle at the very bottom */}
        <CycleStatus />
      </aside>
      <main className="main">
        <Outlet />
      </main>
      <CyclePrompt />
    </div>
  )
}
