import { useRef, useState } from 'react'
import Button from './ui/Button'
import Card from './ui/Card'
import { toPng } from 'html-to-image'
import { money, unitLabel } from '../lib/format'
import { useIsPhone } from '../lib/useIsPhone'

export type PosterItem = { name: string; label: string; unit: string; price: number }

type Props = {
  weekStart: string
  items: PosterItem[]
}

// Friday poster for the suki: copy as text or download as picture
export default function PosterBox({ weekStart, items }: Props) {
  const phone = useIsPhone()
  const posterRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false) // the Edit checkbox
  const [edited, setEdited] = useState<string | null>(null) // the text after the user changed it

  // group lines by veggie
  const groups: Record<string, PosterItem[]> = {}
  items.forEach((i) => {
    if (!groups[i.name]) groups[i.name] = []
    groups[i.name].push(i)
  })

  const title = 'Fresh This Week - Week of ' + weekStart

  // the poster text for Messenger (made from the prices, until the user changes it)
  const lines = Object.entries(groups).map(([name, list]) => {
    const prices = list.map((i) => `${i.label}: ${money(i.price)} per ${unitLabel(i.unit)}`).join(', ')
    return `${name} - ${prices}`
  })
  const made = `${title}\n\n${lines.join('\n')}\n\nOrder until Saturday 4:00 PM. Message us to order!`
  const text = edited ?? made

  async function copyText() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
  }

  // download the poster as a picture (made from the text above)
  async function downloadImage() {
    if (!posterRef.current) return
    setError('')
    try {
      // a small window shrinks the page text, so make the picture bigger by the same amount (same picture on every screen)
      const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      const pixelRatio = (window.devicePixelRatio || 1) * Math.max(1, 16 / rootPx)
      const url = await toPng(posterRef.current, { backgroundColor: '#ffffff', pixelRatio })
      const link = document.createElement('a')
      link.download = 'poster-' + weekStart + '.png'
      link.href = url
      link.click()
    } catch {
      setError('Could not make the picture. Try Copy Poster Text instead.')
    }
  }

  const editBox = (
    <label>
      <input type="checkbox" checked={editing} onChange={(e) => setEditing(e.target.checked)} />
      Edit
    </label>
  )

  return (
    <Card className="poster-card">
      {phone ? (
        <>
          {/* phone: Edit beside the title */}
          <div className="poster-head">
            <h2>Friday Poster</h2>
            {editBox}
          </div>
          <p className="poster-note">Veggies with harvest logged this week.</p>
        </>
      ) : (
        <>
          <h2>Friday Poster</h2>
          {/* the line on the left, Edit checkbox on the right */}
          <div className="saved-head poster-sub">
            <p>Veggies with harvest logged this week.</p>
            {editBox}
          </div>
        </>
      )}

      <textarea
        rows={12}
        readOnly={!editing}
        className={editing ? '' : 'locked-text'}
        value={text}
        onChange={(e) => {
          setEdited(e.target.value)
          setCopied(false)
        }}
      />

      {/* the picture is drawn from the text, off the screen */}
      <div className="poster-off">
        <div ref={posterRef} className="poster poster-hidden">
          {text}
        </div>
      </div>

      <div className="modal-actions">
        <Button className="poster-copy" onClick={copyText} disabled={items.length === 0 && edited === null}>
          {copied ? 'Copied!' : 'Copy Poster Text'}
        </Button>
        <Button variant="outline" onClick={downloadImage} disabled={items.length === 0 && edited === null}>
          {phone ? 'Download Img' : 'Download Poster Image'}
        </Button>
      </div>
      {error && <p>{error}</p>}
    </Card>
  )
}
