import type { ReactNode } from 'react'
import Card from './Card'
import { Skeleton } from './Skeleton'

// grey shapes of the PHONE layouts, so the page does not jump when it loads

type Props = {
  kind: 'orders' | 'tables' | 'form' | 'analytics' | 'tiles' | 'list' | 'picker' | 'settings'
  title?: boolean
}

const times = (count: number) => Array.from({ length: count }, (_, n) => n)

// things side by side
const Row = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={('sk-line ' + className).trim()}>{children}</div>
)

const Heading = ({ width = '60%' }: { width?: string }) => <Skeleton width={width} height="1.4rem" />
const Field = ({ className = '' }: { className?: string }) => <Skeleton height="2.667rem" className={className} />

// a small card: name and price, then a few lines
function Compact({ lines = 1 }: { lines?: number }) {
  return (
    <div className="compact-card sk-stack">
      <Row className="apart">
        <Skeleton width="40%" />
        <Skeleton width="22%" />
      </Row>
      {times(lines).map((n) => (
        <Skeleton key={n} height="0.9rem" />
      ))}
    </div>
  )
}

// a list card: title, search, dropdowns, small cards
function ListCard({ selects, lines }: { selects: number; lines: number }) {
  return (
    <Card className="sk-card">
      <Heading />
      <Field />
      <Row>
        {times(selects + 1).map((n) => (
          <Field key={n} className="grow" />
        ))}
      </Row>
      <Compact lines={lines} />
      <Compact lines={lines} />
    </Card>
  )
}

// veggie cards, 3 in a row
const Tiles = ({ count }: { count: number }) => (
  <div className="sk-three">
    {times(count).map((n) => (
      <Skeleton key={n} height="4rem" />
    ))}
  </div>
)

export default function PhoneSkeleton({ kind, title = false }: Props) {
  return (
    <div className="skeleton-page" role="status" aria-label="Loading">
      {/* New Order has no title on a phone */}
      {title && kind !== 'picker' && (
        <Row className="apart">
          <Skeleton width="55%" height="1.8rem" />
          {(kind === 'tables' || kind === 'list' || kind === 'tiles') && (
            <Skeleton width={kind === 'tables' ? '35%' : '2.444rem'} height="2.2rem" />
          )}
        </Row>
      )}

      {kind === 'orders' && (
        <>
          <Card className="sk-card">
            <Heading width="45%" />
            {times(5).map((n) => (
              <Skeleton key={n} height="2.2rem" />
            ))}
            <Row className="apart">
              <Skeleton width="25%" />
              <Skeleton width="45%" height="2.4rem" />
            </Row>
          </Card>
          <Card className="sk-card">
            <Skeleton width="30%" />
            <Skeleton width="55%" height="2rem" />
          </Card>
          <Row>
            <Skeleton height="5rem" className="grow" />
            <Skeleton height="5rem" className="grow" />
          </Row>
          <Card className="sk-card">
            <Field />
            <Row>
              <Field className="grow" />
              <Field className="grow" />
              <Field className="grow" />
            </Row>
          </Card>
          <Card className="sk-card">
            <Row className="apart">
              <Skeleton width="25%" />
              <Skeleton width="30%" />
            </Row>
            <Heading />
            <Compact />
            <Row className="apart">
              <Skeleton width="20%" />
              <Skeleton width="30%" height="1.6rem" />
            </Row>
            <Row>
              <Skeleton width="2.667rem" height="3rem" />
              <Skeleton height="3rem" className="grow" />
              <Skeleton width="2.667rem" height="3rem" />
            </Row>
          </Card>
        </>
      )}

      {/* new order: pick the customer */}
      {kind === 'picker' && (
        <Card className="sk-card">
          <Heading width="80%" />
          <Field />
          <Field />
          <div className="sk-dash" />
          {times(4).map((n) => (
            <Field key={n} />
          ))}
        </Card>
      )}

      {/* harvest log */}
      {kind === 'form' && (
        <>
          <Card className="sk-card">
            <Heading width="45%" />
            <Row>
              <Field className="grow" />
              <Skeleton width="25%" height="2.667rem" />
            </Row>
            <Tiles count={6} />
            <Field />
            <Field />
            <Field />
            <Row>
              <Field className="grow" />
              <Field className="grow" />
            </Row>
          </Card>
          <Card className="sk-card">
            <Heading width="75%" />
            <Skeleton height="2.4rem" />
            <Skeleton height="2.4rem" />
          </Card>
          <Card className="sk-card">
            <Heading width="45%" />
            <Row>
              <Field className="grow" />
              <Skeleton width="28%" height="2.667rem" />
            </Row>
            <Compact lines={3} />
          </Card>
        </>
      )}

      {/* stock */}
      {kind === 'tables' && (
        <>
          <ListCard selects={2} lines={4} />
          <ListCard selects={3} lines={4} />
        </>
      )}

      {kind === 'analytics' && (
        <>
          <Row>
            <Skeleton height="5rem" className="grow" />
            <Skeleton height="5rem" className="grow" />
          </Row>
          <Skeleton height="5rem" />
          <ListCard selects={2} lines={1} />
          <ListCard selects={2} lines={1} />
        </>
      )}

      {/* vegetables settings */}
      {kind === 'tiles' && (
        <Card className="sk-card">
          {/* inside the page the real search is already there */}
          {title && (
            <Row>
              <Field className="grow" />
              <Skeleton width="25%" height="2.667rem" />
            </Row>
          )}
          <Tiles count={12} />
        </Card>
      )}

      {/* customers */}
      {kind === 'list' && (
        <>
          {title && (
            <Card className="sk-card">
              <Field />
              <Field />
            </Card>
          )}
          {times(3).map((n) => (
            <Card className="sk-card" key={n}>
              <Heading />
              <Row>
                <Field className="grow" />
                <Field className="grow" />
                <Field className="grow" />
              </Row>
              <Skeleton height="6rem" />
            </Card>
          ))}
        </>
      )}

      {kind === 'settings' && (
        <>
          {times(3).map((n) => (
            <Card className="sk-card" key={n}>
              <Heading width="50%" />
              <Field />
              <Field />
              <Row className="end">
                <Skeleton width="45%" height="2.4rem" />
              </Row>
            </Card>
          ))}
        </>
      )}
    </div>
  )
}
