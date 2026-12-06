// show money like ₱1,200.00
export function money(n: number) {
  return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// show size and quality like "Medium Regular"
export function variantLabel(size: string | null, quality: string | null) {
  const words = [size, quality].filter(Boolean) as string[]
  if (words.length === 0) return 'Standard'
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

// "medium" becomes "Medium" ("-" when empty)
export function titleCase(word: string | null) {
  return word ? word.charAt(0).toUpperCase() + word.slice(1) : '-'
}

// show a time like "23:59" as "11:59 PM"
export function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number)
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
}

// "1 kg" becomes "kg" (the label next to an amount)
export function unitName(unit: string) {
  return unit.replace(/^[\d.\s]+/, '').trim() || unit
}
