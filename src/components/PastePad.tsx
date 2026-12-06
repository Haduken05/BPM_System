import { useEffect, useRef } from 'react'
import Card from './ui/Card'

type Props = {
  text: string // the pasted message
  done: number[] // ticked lines
  onChange: (text: string, done: number[]) => void
  height: number | null // fixed height (when it is as tall as the produce card), else it grows
  onNeed: (px: number) => void // how tall the card would be if nothing limited it
}

// paste the Messenger message, tick lines when encoded
export default function PastePad({ text, done, onChange, height, onNeed }: Props) {
  const cardRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)

  // split the pasted text into lines
  const lines = text.split('\n').map((l) => l.trim())

  // tick or untick a line
  function toggle(index: number) {
    onChange(text, done.includes(index) ? done.filter((i) => i !== index) : [...done, index])
  }

  // tell the page how tall the card wants to be (top part + all the lines + bottom space)
  useEffect(() => {
    const card = cardRef.current
    const scroll = scrollRef.current
    const inner = innerRef.current
    if (!card || !scroll || !inner) return
    const measure = () => {
      const style = getComputedStyle(card)
      const bottom = parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth)
      if (card.offsetHeight > 0) onNeed(scroll.offsetTop + inner.offsetHeight + bottom)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(inner)
    observer.observe(card)
    measure()
    return () => observer.disconnect()
  }, [onNeed])

  return (
    <Card className="paste-card" ref={cardRef} style={height ? { height } : undefined}>
      <h2>Paste your Customer Message from Messenger</h2>
      <textarea
        rows={5}
        placeholder="Paste the Messenger order here"
        value={text}
        onChange={(e) => onChange(e.target.value, [])}
      />
      {/* the lines scroll inside the card, the card never grows past the produce card */}
      <div className="paste-scroll" ref={scrollRef}>
        <div className="paste-list" ref={innerRef}>
          {lines.map(
            (line, i) =>
              line && (
                <div key={i} className={'paste-line' + (done.includes(i) ? ' done' : '')}>
                  <label>
                    <input type="checkbox" checked={done.includes(i)} onChange={() => toggle(i)} />
                    {line}
                  </label>
                </div>
              )
          )}
        </div>
      </div>
    </Card>
  )
}
