import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { money } from '../lib/format'

export type PosterItem = { name: string; label: string; unit: string; price: number }

type Props = {
  weekStart: string
  items: PosterItem[]
}

// Friday poster for the suki: copy as text or download as picture
export default function PosterBox({ weekStart, items }: Props) {
  const posterRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  // group lines by veggie
  const groups: Record<string, PosterItem[]> = {}
  items.forEach((i) => {
    if (!groups[i.name]) groups[i.name] = []
    groups[i.name].push(i)
  })

  const title = 'Fresh This Week - Week of ' + weekStart

  // text for Messenger
  function getText() {
    const lines = Object.entries(groups).map(([name, list]) => {
      const prices = list.map((i) => `${i.label}: ${money(i.price)} per ${i.unit}`).join(', ')
      return `${name} - ${prices}`
    })
    return `${title}\n\n${lines.join('\n')}\n\nOrder until Saturday 4:00 PM. Message us to order!`
  }

  async function copyText() {
    await navigator.clipboard.writeText(getText())
    setCopied(true)
  }

  // download the poster as a picture
  async function downloadImage() {
    if (!posterRef.current) return
    setError('')
    try {
      const url = await toPng(posterRef.current, { backgroundColor: '#ffffff' })
      const link = document.createElement('a')
      link.download = 'poster-' + weekStart + '.png'
      link.href = url
      link.click()
    } catch {
      setError('Could not make the picture. Try Copy Poster Text instead.')
    }
  }

  return (
    <div className="box">
      <h2>Friday Poster</h2>
      <p>Veggies with harvest logged this week.</p>

      <div ref={posterRef} className="poster">
        <h2>{title}</h2>
        {Object.entries(groups).map(([name, list]) => (
          <div key={name}>
            <strong>{name}</strong>
            {list.map((i, n) => (
              <div key={n}>
                {i.label}: {money(i.price)} per {i.unit}
              </div>
            ))}
          </div>
        ))}
        {items.length === 0 && <p>No harvest logged yet.</p>}
        <p>Order until Saturday 4:00 PM. Message us to order!</p>
      </div>

      <button onClick={copyText} disabled={items.length === 0}>
        {copied ? 'Copied!' : 'Copy Poster Text'}
      </button>
      <button onClick={downloadImage} disabled={items.length === 0}>
        Download Poster Image
      </button>
      {error && <p>{error}</p>}
    </div>
  )
}
