import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import CycleStatus from './CycleStatus'
import CyclePrompt from './CyclePrompt'
import Badge from './ui/Badge'
import Card from './ui/Card'
import Icon from './ui/Icon'
import type { IconName } from './ui/Icon'
import IconButton from './ui/IconButton'

const ADMIN_PILL_LINK = 'https://q.me-qr.com/4sfiez0u'

// sidebar links
// (the icon shows when the sidebar is collapsed)
const NAV: { to: string; label: string; icon: IconName; adminOnly?: boolean }[] = [
  { to: '/orders', label: 'Orders', icon: 'orders' },
  { to: '/customers', label: 'Customer Profiles', icon: 'users' },
  { to: '/harvest', label: 'Harvest Log', icon: 'sprout' },
  { to: '/stock', label: 'Stock', icon: 'warehouse' },
  { to: '/analytics', label: 'Analytics & Sales', icon: 'chart', adminOnly: true },
  { to: '/vegetables', label: 'Vegetables Settings', icon: 'carrot' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

export default function Layout() {
  const { session, role, displayName, signOut } = useAuth()
  const [open, setOpen] = useState(false) // the menu on a phone
  // the sidebar on a wide screen (remembered)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('bpm-sidebar-collapsed') === 'yes')
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 800px)').matches)

  // know when the screen is a phone
  useEffect(() => {
    const query = window.matchMedia('(max-width: 800px)')
    const change = () => setPhone(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])

  // the three lines: the menu on a phone, the whole sidebar on a wide screen
  const isOpen = phone ? open : !collapsed
  const buttonIcon: IconName = phone ? (open ? 'x' : 'menu') : collapsed ? 'arrow-right' : 'arrow-left'
  function toggleMenu() {
    if (phone) {
      setOpen(!open)
      return
    }
    localStorage.setItem('bpm-sidebar-collapsed', collapsed ? 'no' : 'yes')
    setCollapsed(!collapsed)
  }

  return (
    <div className="layout">
      <aside className={"sidebar" + (open ? " open" : "") + (collapsed ? " collapsed" : "")}>
        {/* title with the button beside it: arrow on a wide screen, three lines on a phone */}
        <div className="side-head">
          <h2>Suki Prototype</h2>
          <button type="button" className="menu-btn" aria-label={isOpen ? 'Close menu' : 'Open menu'} onClick={toggleMenu}>
            <Icon name={buttonIcon} size={26} />
          </button>
        </div>
        <NavLink to="/orders/new" className="new-order" onClick={() => setOpen(false)}>
          <span className="nav-icon">
            <Icon name="plus" size={22} />
          </span>
          <span className="nav-label">+ New Order</span>
        </NavLink>
        <nav>
          {NAV.filter((n) => !n.adminOnly || role === 'admin').map((n) => (
            <div key={n.to}>
              <NavLink to={n.to} end={n.to === '/orders'} onClick={() => setOpen(false)}>
                <span className="nav-icon">
                  <Icon name={n.icon} size={22} />
                </span>
                <span className="nav-label">{n.label}</span>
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

        {/* collapsed sidebar: your account and the cycle are just icons (press one to open the sidebar) */}
        <div className="rail-only">
          <button type="button" className="rail-btn" title={displayName + (role ? ' (' + role + ')' : '')} onClick={toggleMenu}>
            <Icon name="user" size={22} />
          </button>
          <button type="button" className="rail-btn" title="Current cycle" onClick={toggleMenu}>
            <Icon name="cycle" size={22} />
          </button>
        </div>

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
