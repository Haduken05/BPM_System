import { useState } from 'react'
import type { ReactNode } from 'react'
import { useIsPhone } from '../../lib/useIsPhone'
import Button from './Button'

type Props = {
  search: ReactNode // the search box
  children: ReactNode // the dropdowns and the Clear button
  active?: number // how many dropdowns are in use (shown on the Filter button)
}

// search and filters. Wide screen: all in one row.
// Phone: search and a Filter button, which opens the dropdowns under them.
export default function FilterBar({ search, children, active = 0 }: Props) {
  const phone = useIsPhone()
  const [open, setOpen] = useState(false)

  if (!phone) {
    return (
      <div className="log-filters">
        {search}
        {children}
      </div>
    )
  }

  return (
    <div className="filter-fold">
      <div className="filter-top">
        {search}
        <Button aria-expanded={open} onClick={() => setOpen(!open)}>
          Filter{active > 0 ? ' (' + active + ')' : ''}
        </Button>
      </div>
      {open && <div className="log-filters filter-grid">{children}</div>}
    </div>
  )
}
