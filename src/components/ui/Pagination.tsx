import type { ReactNode } from 'react'
import Button from './Button'

type Props = {
  page: number // current page, starts at 0
  pageCount: number
  onPage: (page: number) => void
  summary?: ReactNode // text on the left, for example "7 Showing Veggies"
}

// a bottom line: summary on the left, Previous / Next on the right
export default function Pagination({ page, pageCount, onPage, summary }: Props) {
  return (
    <div className="pagination">
      <span className="pagination-summary">{summary}</span>
      <div className="pagination-buttons">
        <span>
          Page {page + 1} of {Math.max(pageCount, 1)}
        </span>
        <Button variant="outline" disabled={page === 0} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button variant="outline" disabled={page >= pageCount - 1} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  )
}
