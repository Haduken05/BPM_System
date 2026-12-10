import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { useIsPhone } from '../lib/useIsPhone'
import { useSwipe } from '../lib/useSwipe'
import CycleStatus from './CycleStatus'
import CyclePrompt from './CyclePrompt'
import Badge from './ui/Badge'
import Card from './ui/Card'
import Drawer from './ui/Drawer'
import Icon from './ui/Icon'
import type { IconName } from './ui/Icon'
import IconButton from './ui/IconButton'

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
  const navigate = useNavigate()
  const { session, role, displayName, signOut } = useAuth()
  const [open, setOpen] = useState(false) // the menu on a phone
  // the sidebar on a wide screen (remembered)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('bpm-sidebar-collapsed') === 'yes')
  const phone = useIsPhone()

  // phone: swipe right opens the menu, swipe left closes it
  useSwipe(
    () => phone && setOpen(true),
    () => setOpen(false)
  )

  // the arrow of the wide sidebar
  function toggleSidebar() {
    localStorage.setItem('bpm-sidebar-collapsed', collapsed ? 'no' : 'yes')
    setCollapsed(!collapsed)
  }

  // + New Order and the pages (a tap closes the phone menu)
  const links = (
    <>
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
    </>
  )

  // who is logged in: name, role, logout
  const account = (
    <Card className="account" title={session?.user.email}>
      <div className="account-info">
        <strong>{displayName}</strong>
        {role && (
          <span
            onClick={() => {
              // easter egg: the Admin badge opens the hidden minigame
              if (role === 'admin') {
                setOpen(false)
                navigate('/minigame', { state: { egg: true } }) // the mark that lets the game open
              }
            }}
          >
            <Badge kind={'role-' + role}>{role === 'admin' ? 'Admin' : 'Staff'}</Badge>
          </span>
        )}
      </div>
      <IconButton icon="logout" label="Log out" onClick={signOut} />
    </Card>
  )

  return (
    <div className="layout">
      {phone ? (
        <>
          {/* phone: a top bar, and the menu slides in from the left */}
          <header className="sidebar mobile-bar">
            <button type="button" className="menu-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
              <Icon name="menu" size={26} />
            </button>
            {account}
          </header>
          <Drawer open={open} onClose={() => setOpen(false)} label="Menu">
            <aside className="sidebar">
              <div className="side-head">
                <h2>Suki Prototype</h2>
                <button type="button" className="menu-btn" aria-label="Close menu" onClick={() => setOpen(false)}>
                  <Icon name="x" size={26} />
                </button>
              </div>
              {links}
              {/* current cycle at the very bottom */}
              <CycleStatus />
            </aside>
          </Drawer>
        </>
      ) : (
        <aside className={'sidebar' + (collapsed ? ' collapsed' : '')}>
          {/* title with the arrow beside it */}
          <div className="side-head">
            <h2>Suki Prototype</h2>
            <button type="button" className="menu-btn" aria-label={collapsed ? 'Open menu' : 'Close menu'} onClick={toggleSidebar}>
              <Icon name={collapsed ? 'arrow-right' : 'arrow-left'} size={26} />
            </button>
          </div>
          {links}
          {account}

          {/* collapsed sidebar: your account and the cycle are just icons (press one to open the sidebar) */}
          <div className="rail-only">
            <button type="button" className="rail-btn" title={displayName + (role ? ' (' + role + ')' : '')} onClick={toggleSidebar}>
              <Icon name="user" size={22} />
            </button>
            <button type="button" className="rail-btn" title="Current cycle" onClick={toggleSidebar}>
              <Icon name="cycle" size={22} />
            </button>
          </div>

          {/* current cycle at the very bottom */}
          <CycleStatus />
        </aside>
      )}
      <main className="main">
        <Outlet />
      </main>
      <CyclePrompt />
    </div>
  )
}
