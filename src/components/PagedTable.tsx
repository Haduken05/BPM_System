import { useState } from 'react'
import type { ReactNode } from 'react'
import Button from './ui/Button'
import EmptyState from './ui/EmptyState'
import Pagination from './ui/Pagination'
import SearchInput from './ui/SearchInput'
import { useIsPhone } from '../lib/useIsPhone'

// one filter: a dropdown. "test" says if a row passes the chosen option.
export type TableFilter<T> = {
  all: string // text of the "no filter" option, for example "Any Amount"
  options: { value: string; label: string }[]
  test: (row: T, value: string) => boolean
}

type Props<T> = {
  title: string
  titleAside?: ReactNode // something beside the title, on the right (for example a total)
  headers: string[]
  rows: T[]
  rowKey: (row: T) => string
  renderRow: (row: T) => ReactNode // the cells (<td>) of one row
  renderCard?: (row: T) => ReactNode // one row as a CompactCard, used instead of the table on a phone
  searchText: (row: T) => string // what the search looks in
  searchPlaceholder: string
  // another control used instead of the search box (for example the week picker)
  customSearch?: { box: ReactNode; test: (row: T) => boolean; active: boolean; clear: () => void }
  filters: TableFilter<T>[]
  emptyText: string // when there are no rows at all
  summary: string // for example "Veggies" (shows "3 Veggies")
  perPage?: number
}

// a card with a table: search, filters, 10 rows per page
export default function PagedTable<T>({
  title,
  titleAside,
  headers,
  rows,
  rowKey,
  renderRow,
  renderCard,
  searchText,
  searchPlaceholder,
  customSearch,
  filters,
  emptyText,
  summary,
  perPage = 10,
}: Props<T>) {
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState<string[]>(() => filters.map(() => ''))
  const [page, setPage] = useState(0)
  const phone = useIsPhone()

  const text = search.trim().toLowerCase()
  const shown = rows.filter(
    (r) =>
      (customSearch ? customSearch.test(r) : !text || searchText(r).toLowerCase().includes(text)) &&
      filters.every((f, n) => !chosen[n] || f.test(r, chosen[n]))
  )
  const pageCount = Math.ceil(shown.length / perPage)
  const current = Math.min(page, Math.max(pageCount - 1, 0))
  const onPage = shown.slice(current * perPage, current * perPage + perPage)

  return (
    <div className="box">
      <div className="table-title">
        <h2>{title}</h2>
        {titleAside}
      </div>

      <div className="log-filters">
        {customSearch ? (
          customSearch.box
        ) : (
          <SearchInput
            className="log-search"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(0)
            }}
          />
        )}
        {filters.map((f, n) => (
          <select
            key={n}
            value={chosen[n]}
            onChange={(e) => {
              setChosen(chosen.map((c, i) => (i === n ? e.target.value : c)))
              setPage(0)
            }}
          >
            <option value="">{f.all}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ))}
        <Button
          variant="danger"
          disabled={!search && !customSearch?.active && chosen.every((c) => !c)}
          onClick={() => {
            setSearch('')
            customSearch?.clear()
            setChosen(filters.map(() => ''))
            setPage(0)
          }}
        >
          Clear
        </Button>
      </div>

      {phone && renderCard ? (
        // phone: one small card per row
        <div className="compact-list">
          {onPage.map((r) => (
            <div key={rowKey(r)}>{renderCard(r)}</div>
          ))}
          {rows.length === 0 && <p className="hint">{emptyText}</p>}
        </div>
      ) : (
        <table className="center-table">
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {onPage.map((r) => (
              <tr key={rowKey(r)}>{renderRow(r)}</tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={headers.length}>{emptyText}</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      {rows.length > 0 && shown.length === 0 && (
        <EmptyState compact icon="search-x" title="Nothing Found">
          Try a different search or filter.
        </EmptyState>
      )}
      <Pagination
        page={current}
        pageCount={pageCount}
        onPage={setPage}
        total={shown.length}
        showing={onPage.length}
        noun={summary}
      />
    </div>
  )
}
