import type { CSSProperties } from 'react'
import Card from './Card'
import PhoneSkeleton from './PhoneSkeleton'
import { useIsPhone } from '../../lib/useIsPhone'

// a grey block that pulses while the real thing is loading
export function Skeleton({ width, height = '1.2rem', className = '' }: { width?: string; height?: string; className?: string }) {
  const style: CSSProperties = { width, height }
  return <div className={('skeleton ' + className).trim()} style={style} aria-hidden="true" />
}

// the page title row
function TitleRow() {
  return (
    <div className="sk-row sk-title">
      <Skeleton width="14rem" height="2.2rem" />
      <Skeleton width="10rem" height="2.2rem" />
    </div>
  )
}

// search and filters row
function FilterRow({ count = 3 }: { count?: number }) {
  return (
    <div className="sk-row">
      <Skeleton height="2.667rem" className="grow" />
      {Array.from({ length: count - 1 }, (_, n) => (
        <Skeleton key={n} width="8rem" height="2.667rem" />
      ))}
    </div>
  )
}

// a card with a title, a filter row and some table rows
function TableCard({ rows = 6 }: { rows?: number }) {
  return (
    <Card className="sk-card">
      <Skeleton width="12rem" height="1.6rem" />
      <FilterRow />
      {Array.from({ length: rows }, (_, n) => (
        <div className="sk-row" key={n}>
          <Skeleton width="30%" />
          <Skeleton width="20%" />
          <Skeleton width="20%" />
          <Skeleton className="grow" />
        </div>
      ))}
    </Card>
  )
}

type Props = {
  // orders = the Orders page, tables = pages with tables, form = a form and a table,
  // analytics = stat cards and tables, tiles = veggie cards, list = a list of cards, lines = a few lines
  // picker = New Order, settings = Settings (they have their own shapes on a phone)
  kind: 'orders' | 'tables' | 'form' | 'analytics' | 'tiles' | 'list' | 'lines' | 'picker' | 'settings'
  title?: boolean // draw the page title row too
}

// the skeleton of a page: the same shapes as the real page, in grey, so nothing jumps when it loads
export default function PageSkeleton({ kind, title = false }: Props) {
  const phone = useIsPhone()
  if (phone && kind !== 'lines') return <PhoneSkeleton kind={kind} title={title} />

  return (
    <div className="skeleton-page" role="status" aria-label="Loading">
      {title && <TitleRow />}

      {kind === 'orders' && (
        <>
          <div className="sk-grid two">
            <Card className="sk-card">
              <Skeleton width="9rem" height="1.6rem" />
              <Skeleton height="2.4rem" />
              <Skeleton height="2.4rem" />
              <Skeleton height="2.4rem" />
            </Card>
            <Card className="sk-card">
              <Skeleton width="10rem" height="1.6rem" />
              {Array.from({ length: 4 }, (_, n) => (
                <Skeleton key={n} height="1.6rem" />
              ))}
            </Card>
          </div>
          <Card className="sk-card">
            <FilterRow count={4} />
          </Card>
          <div className="sk-grid two">
            {Array.from({ length: 4 }, (_, n) => (
              <Card className="sk-card" key={n}>
                <div className="sk-row">
                  <Skeleton width="9rem" height="1.6rem" />
                  <Skeleton width="6rem" height="1.6rem" />
                </div>
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} height="2.2rem" />
                ))}
                <Skeleton height="2.667rem" />
              </Card>
            ))}
          </div>
        </>
      )}

      {kind === 'tables' && (
        <>
          <TableCard />
          <TableCard />
        </>
      )}

      {(kind === 'form' || kind === 'picker') && (
        <>
          <Card className="sk-card">
            <div className="sk-grid two">
              <div className="sk-col">
                <Skeleton height="2.667rem" />
                <Skeleton height="2.667rem" />
                <Skeleton height="2.667rem" />
                <Skeleton height="2.667rem" />
              </div>
              <div className="sk-grid three">
                {Array.from({ length: 9 }, (_, n) => (
                  <Skeleton key={n} height="6rem" />
                ))}
              </div>
            </div>
          </Card>
          <TableCard />
        </>
      )}

      {kind === 'analytics' && (
        <>
          <div className="sk-grid three">
            {Array.from({ length: 3 }, (_, n) => (
              <Card className="sk-card" key={n}>
                <Skeleton width="8rem" />
                <Skeleton width="12rem" height="2rem" />
              </Card>
            ))}
          </div>
          <div className="sk-grid two">
            <TableCard rows={5} />
            <TableCard rows={5} />
          </div>
          <TableCard />
        </>
      )}

      {kind === 'tiles' && (
        <>
          <FilterRow count={2} />
          <div className="sk-grid tiles">
            {Array.from({ length: 10 }, (_, n) => (
              <Skeleton key={n} height="6.8rem" />
            ))}
          </div>
        </>
      )}

      {kind === 'list' && (
        <>
          {Array.from({ length: 4 }, (_, n) => (
            <Card className="sk-card" key={n}>
              <div className="sk-row">
                <Skeleton width="12rem" height="1.6rem" />
                <Skeleton width="5rem" height="1.6rem" />
              </div>
              <Skeleton height="2.4rem" />
            </Card>
          ))}
        </>
      )}

      {(kind === 'lines' || kind === 'settings') && (
        <>
          <Skeleton height="1.6rem" />
          <Skeleton height="1.6rem" />
          <Skeleton width="60%" height="1.6rem" />
        </>
      )}
    </div>
  )
}
