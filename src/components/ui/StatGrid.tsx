import type { ReactNode } from 'react'

type Props = {
  items: { label: string; value: ReactNode }[] // filled left to right, 2 per row
  plain?: boolean // no table: one line each, label on the left and value on the right
}

// labels and values inside a compact card: a 2-column table, or plain lines
export default function StatGrid({ items, plain = false }: Props) {
  return (
    <div className={plain ? 'stat-lines' : 'week-table'}>
      {items.map((item) => (
        <span key={item.label}>
          {item.label} <strong>{item.value}</strong>
        </span>
      ))}
    </div>
  )
}
