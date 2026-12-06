import { useState } from 'react'
import type { ReactNode } from 'react'
import Button from './ui/Button'
import EmptyState from './ui/EmptyState'
import Pagination from './ui/Pagination'

// one filter: a dropdown. "test" says if a row passes the chosen option.
export type TableFilter<T> = {
  all: string // text of the "no filter" option, for example "Any Amount"
  options: { value: string; label: string }[]
  test: (row: T, value: string) => boolean
}

type Props<T> = {
  title: string
  headers: string[]
  rows: T[]
  rowKey: (row: T) => string
  renderRow: (row: T) => ReactNode // the cells (<td>) of one row
  searchText: (row: T) => string // what the search looks in
  searchPlaceholder: string
  filters: TableFilter<T>[]
  emptyText: string // when there are no rows at all
  summary: string // for example "Veggies" (shows "3 Veggies")
  perPage?: number
}

// a card with a table: search, filters, 10 rows per page
export default function PagedTable<T>({
  title,
  headers,
  rows,
  rowKey,
  renderRow,
  searchText,
  searchPlaceholder,
  filters,
  emptyText,
  summary,
  perPage = 10,
}: Props<T>) {
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState<string[]>(() => filters.map(() => ''))
  const [page, setPage] = useState(0)

  const text = search.trim().toLowerCase()
  const shown = rows.filter(
    (r) =>
      (!text || searchText(r).toLowerCase().includes(text)) &&
      filters.every((f, n) => !chosen[n] || f.test(r, chosen[n]))
  )
  const pageCount = Math.ceil(shown.length / perPage)
  const current = Math.min(page, Math.max(pageCount - 1, 0))
  const onPage = shown.slice(current * perPage, current * perPage + perPage)

  return (
    <div className="box">
      <h2>{title}</h2>

      <div className="log-filters">
        <input
          className="log-search"
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(0)
          }}
        />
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
          disabled={!search && chosen.every((c) => !c)}
          onClick={() => {
            setSearch('')
            setChosen(filters.map(() => ''))
            setPage(0)
          }}
        >
          Clear
        </Button>
      </div>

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
      {rows.length > 0 && shown.length === 0 && (
        <EmptyState compact icon="search-x" title="Nothing Found">
          Try a different search or filter.
        </EmptyState>
      )}
      <Pagination page={current} pageCount={pageCount} onPage={setPage} summary={shown.length + ' ' + summary} />
    </div>
  )
}
