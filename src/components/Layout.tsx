import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import CycleStatus from './CycleStatus'
import CyclePrompt from './CyclePrompt'

// sidebar links
const NAV = [
  { to: '/orders', label: 'Orders' },
  { to: '/customers', label: 'Customer Profiles' },
  { to: '/suppliers', label: 'Suppliers' },
  { to: '/supplies', label: 'Supplies' },
  { to: '/analytics', label: 'Analytics & Sales', adminOnly: true },
  { to: '/settings', label: 'Settings' },
]

export default function Layout() {
  const { session, role, signOut } = useAuth()

  return (
    <div className="layout">
      <aside className="sidebar">
        <h2>Suki System</h2>
        <NavLink to="/orders/new" className="new-order">
          + New Order
        </NavLink>
        <CycleStatus />
        <nav>
          {NAV.filter((n) => !n.adminOnly || role === 'admin').map((n) => (
            <div key={n.to}>
              <NavLink to={n.to} end={n.to === '/orders'}>
                {n.label}
              </NavLink>
            </div>
          ))}
        </nav>

        {/* who is logged in */}
        <div className="box">
          <div>{session?.user.email}</div>
          <div>Role: {role ?? '...'}</div>
          <button onClick={signOut}>Log out</button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
      <CyclePrompt />
    </div>
  )
}
