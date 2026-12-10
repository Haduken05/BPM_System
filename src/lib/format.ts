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

// "2026-12-06" becomes "Sun, Dec 6, 2026"
export function readableDate(date: string) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-PH', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

// "0.5 kg" is shown as "1/2 kg" and "0.25 kg" as "1/4 kg" (the stored value stays 0.5 / 0.25)
export function unitLabel(unit: string) {
  const size = parseFloat(unit)
  if (unitName(unit) !== 'kg') return unit
  if (size === 0.5) return '1/2 kg'
  if (size === 0.25) return '1/4 kg'
  return unit
}

// the short word after an amount: 1 kg = "kg", 0.5 kg = "1/2 kg", 1 piece = "piece"
export function unitSuffix(unit: string) {
  if (unitName(unit) !== 'kg') return unitName(unit)
  return parseFloat(unit) === 1 ? 'kg' : unitLabel(unit)
}

// "Per kg", "Per 1/2 kg", "Per piece"
export function perLabel(unit: string) {
  return 'Per ' + unitSuffix(unit)
}

// a number of kilos with a fraction sign: 0.25 = "¼", 0.5 = "½", 4.5 = "4½", 3 = "3" (4½ is clearer than "4 1/2")
export function fractionQty(n: number) {
  const whole = Math.floor(n + 1e-9)
  const rest = Math.round((n - whole) * 100) / 100
  if (rest === 0) return String(whole)
  const word = rest === 0.25 ? '¼' : rest === 0.5 ? '½' : rest === 0.75 ? '¾' : ''
  if (!word) return String(Math.round(n * 100) / 100)
  return whole ? whole + word : word
}

// kilos typed as whole numbers and fractions: "4", "1/2", "4 3/4" or without the space "43/4": allowed so far?
// (no decimal point, and the only fractions are 1/4, 1/2 and 3/4, so the digit before the slash is the top of the fraction)
export function isKgTyping(text: string) {
  return /^(\d{1,4}( (1(\/[24]?)?|3(\/4?)?)?)?|\d{0,3}(1\/[24]?|3\/4?))?$/.test(text) && parseKg(text) <= 1000
}

// the number of kilos in typed text: "4 3/4" = 4.75, "43/4" = 4.75, "1/2" = 0.5, "4" = 4 (an unfinished fraction is ignored)
export function parseKg(text: string) {
  const t = text.trim()
  const part = (s: string) => (s === '1/4' ? 0.25 : s === '1/2' ? 0.5 : s === '3/4' ? 0.75 : 0)
  // whole number + fraction, with or without the space
  const full = t.match(/^(\d*) ?([13]\/[24])$/)
  if (full) return (Number(full[1]) || 0) + part(full[2])
  // a fraction that is not finished yet ("4 3/" or "43/"): only the whole number counts
  const open = t.match(/^(\d*) ?[13]\/?$/)
  if (open && t.includes('/')) return Number(open[1]) || 0
  return Number(t.split(' ')[0]) || 0
}

// a weight typed in a packing box: a decimal from the scale ("1.2") or a fraction ("3/4", "4 1/2")
export function parseWeight(text: string) {
  return /[ /]/.test(text.trim()) ? parseKg(text) : Number(text) || 0
}

// kilos written for the box: 4.75 = "4 3/4", 0.5 = "1/2", 3 = "3" (other numbers stay as they are)
export function kgText(n: number) {
  if (!n) return ''
  const whole = Math.floor(n + 1e-9)
  const rest = Math.round((n - whole) * 100) / 100
  const word = rest === 0.25 ? '1/4' : rest === 0.5 ? '1/2' : rest === 0.75 ? '3/4' : ''
  if (rest === 0) return String(whole)
  if (!word) return String(Math.round(n * 100) / 100)
  return whole ? whole + ' ' + word : word
}

// an amount of one price: 3 kg = "3kg", 0.25 kg = "¼ kg", 4 pieces = "4 piece", 2 packs = "2 pack"
export function qtyText(qty: number, unit: string) {
  if (unitSuffix(unit) !== 'kg') return qty + ' ' + unitSuffix(unit)
  const text = fractionQty(qty)
  return /[¼½¾]/.test(text) ? text + ' kg' : text + 'kg'
}

// 40 of "1 kg" becomes "40kg", 3 of "0.5 kg" becomes "1.5kg", 4 of "1 piece" becomes "4 piece"
export function amountText(qty: number, unit: string) {
  const size = parseFloat(unit)
  const name = unitName(unit)
  if (Number.isNaN(size)) return qty + ' ' + name
  const total = Math.round(qty * size * 100) / 100
  // weight sticks to the number (40kg, but 4¾ kg with a fraction), pieces and packs get a space (4 pack)
  return name === 'kg' ? qtyText(total, '1 kg') : total + ' ' + name
}
