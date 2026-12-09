import { useState } from 'react'
import type { ReactNode } from 'react'
import type { VegetableWithVariants } from '../types'
import Button from './ui/Button'
import EmptyState from './ui/EmptyState'
import SlidePages from './ui/SlidePages'
import VeggieTile from './VeggieTile'
import SearchInput from './ui/SearchInput'

type Props = {
  veggies: VegetableWithVariants[]
  chosenId: string
  onChoose: (veggie: VegetableWithVariants) => void
  onUnselect: () => void
  note?: (veggie: VegetableWithVariants) => string | undefined // small word on a card
  children?: ReactNode // shown under the chosen veggie
}

// veggie cards on one page (3 x 2)
const PER_PAGE = 6

// picking a veggie on a phone: sliding pages of cards.
// After choosing, only that veggie and Unselect show, with its details under them.
export default function VeggiePicker({ veggies, chosenId, onChoose, onUnselect, note, children }: Props) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0) // remembered, so Unselect goes back to the same page
  const chosen = veggies.find((v) => v.id === chosenId)

  if (chosen) {
    return (
      <div className="veggie-picker">
        <div className="harvest-pair">
          <VeggieTile name={chosen.name} note={note?.(chosen)} selected onClick={() => {}} />
          <VeggieTile className="unselect" name="Unselect" icon="x" selected={false} onClick={onUnselect} />
        </div>
        {children}
      </div>
    )
  }

  const text = search.trim().toLowerCase()
  const shown = veggies.filter((v) => !text || v.name.toLowerCase().includes(text))
  const pageCount = Math.max(Math.ceil(shown.length / PER_PAGE), 1)
  const pages = Array.from({ length: pageCount }, (_, n) => shown.slice(n * PER_PAGE, (n + 1) * PER_PAGE))

  return (
    <div className="veggie-picker">
      <div className="harvest-search">
        <SearchInput
          placeholder="Search veggie"
          value={search}
          onChange={(value) => {
            setSearch(value)
            setPage(0)
          }}
        />
        <Button variant="danger" disabled={!search} onClick={() => setSearch('')}>
          Clear
        </Button>
      </div>
      <SlidePages
        start={page}
        onPage={setPage}
        dotLabel={(n) => 'Veggies page ' + (n + 1)}
        pages={pages.map((group) => (
          <div className="veggie-pick-grid">
            {group.map((v) => (
              <VeggieTile key={v.id} name={v.name} note={note?.(v)} selected={false} onClick={() => onChoose(v)} />
            ))}
          </div>
        ))}
      />
      {shown.length === 0 && (
        <EmptyState compact icon="search-x" title="No Veggies Found">
          Try a different name.
        </EmptyState>
      )}
    </div>
  )
}
