import type { ReactNode } from 'react'
import Button from './Button'
import IconButton from './IconButton'
import { useIsPhone } from '../../lib/useIsPhone'

type Props = {
  page: number // current page, starts at 0
  pageCount: number
  onPage: (page: number) => void
  summary?: ReactNode // text on the left, for example "7 Showing Veggies"
  // or let it count: a phone shows how many are on this page, a wide screen shows the total
  total?: number
  showing?: number
  noun?: string // for example "Weeks"
}

// a bottom line: summary on the left, Previous / Next on the right (arrows on a phone)
export default function Pagination({ page, pageCount, onPage, summary, total, showing, noun }: Props) {
  const phone = useIsPhone()
  const first = page === 0
  const last = page >= pageCount - 1

  return (
    <div className="pagination">
      <span className="pagination-summary">{summary ?? (phone ? showing : total) + ' ' + noun}</span>
      <div className="pagination-buttons">
        <span>
          Page {page + 1} of {Math.max(pageCount, 1)}
        </span>
        {phone ? (
          // phone: just arrows, so everything fits in one row
          <>
            <IconButton icon="arrow-left" label="Previous page" disabled={first} onClick={() => onPage(page - 1)} />
            <IconButton icon="arrow-right" label="Next page" disabled={last} onClick={() => onPage(page + 1)} />
          </>
        ) : (
          <>
            <Button variant="outline" disabled={first} onClick={() => onPage(page - 1)}>
              Previous
            </Button>
            <Button variant="outline" disabled={last} onClick={() => onPage(page + 1)}>
              Next
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
