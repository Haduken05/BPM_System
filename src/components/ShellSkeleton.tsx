import { useLocation } from 'react-router-dom'
import PageSkeleton, { Skeleton } from './ui/Skeleton'

// the skeleton of the whole system (sidebar and page), shown while the login is checked.
// The page part follows the address, so it looks like the page you are going to.
export default function ShellSkeleton() {
  const { pathname } = useLocation()

  const page =
    pathname.startsWith('/orders/new') ? <PageSkeleton kind="form" title />
    : pathname.startsWith('/orders') ? <PageSkeleton kind="orders" title />
    : pathname.startsWith('/customers') ? <PageSkeleton kind="list" title />
    : pathname.startsWith('/harvest') ? <PageSkeleton kind="form" title />
    : pathname.startsWith('/stock') ? <PageSkeleton kind="tables" title />
    : pathname.startsWith('/analytics') ? <PageSkeleton kind="analytics" title />
    : pathname.startsWith('/vegetables') ? <PageSkeleton kind="tiles" title />
    : <PageSkeleton kind="lines" title />

  return (
    <div className="layout" role="status" aria-label="Loading">
      <aside className="sidebar sidebar-skeleton">
        <Skeleton width="10rem" height="1.8rem" />
        <Skeleton height="2.8rem" />
        {Array.from({ length: 7 }, (_, n) => (
          <Skeleton key={n} height="2.4rem" />
        ))}
      </aside>
      <main className="main">{page}</main>
    </div>
  )
}
