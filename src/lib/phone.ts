// mobile numbers look like 0968-234-5672

// 11 digits (or less while typing) that always start with 09
export function phoneDigits(text: string) {
  let d = text.replace(/\D/g, '')
  if (d === '' || d === '0') return d
  if (d.startsWith('639')) d = '0' + d.slice(2) // pasted as +63 9xx
  else if (d.startsWith('9')) d = '0' + d
  else if (!d.startsWith('09')) d = '09' + d.replace(/^0/, '')
  return d.slice(0, 11)
}

// puts the dashes in: 4 - 3 - 4
export function dashPhone(digits: string) {
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 11)].filter(Boolean).join('-')
}

// for showing a saved number. Anything that is not a full mobile number stays as it was saved
export function formatPhone(saved: string) {
  const d = saved.replace(/\D/g, '')
  const mobile = /^(0|63)?9\d{9}$/.test(d)
  return mobile ? dashPhone(phoneDigits(d)) : saved
}
