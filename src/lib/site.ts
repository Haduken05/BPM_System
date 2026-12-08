// the public address of the system (used in the links sent to customers)
const SITE_URL = 'https://suki-prototype-bpm.vercel.app'

// the tracking page of one order
export function trackLink(code: string) {
  return SITE_URL + '/track?code=' + code
}
