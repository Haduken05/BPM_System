import { useEffect, useState } from 'react'

// the same width the CSS uses for the phone layout
const PHONE = '(max-width: 800px)'

// true on a phone-sized screen, and it changes when the window changes
export function useIsPhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches)

  useEffect(() => {
    const query = window.matchMedia(PHONE)
    const change = () => setPhone(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])

  return phone
}
