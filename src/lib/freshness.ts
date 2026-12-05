// days left that trigger each badge
const NEAR_DAYS = 1 // 1 day or less = Near Expiration
const PRIORITIZE_DAYS = 2 // 2 days = Prioritize Delivery

// css class for the badge color
export function badgeClass(label: string) {
  if (label === 'Fresh') return 'fresh'
  if (label === 'Prioritize Delivery') return 'prioritize'
  if (label === 'Near Expiration') return 'near'
  if (label === 'Expired') return 'expired'
  return ''
}

// freshness of one harvest: intake date + shelf life = deadline
export function getFreshness(intakeDate: string, shelfLifeDays: number) {
  const [y, m, d] = intakeDate.split('-').map(Number)
  const deadline = new Date(y, m - 1, d + shelfLifeDays)

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const daysLeft = Math.round((deadline.getTime() - today.getTime()) / 86400000)

  let label = 'Fresh'
  if (daysLeft < 0) label = 'Expired'
  else if (daysLeft <= NEAR_DAYS) label = 'Near Expiration'
  else if (daysLeft <= PRIORITIZE_DAYS) label = 'Prioritize Delivery'

  return { deadline: deadline.toLocaleDateString('en-CA'), daysLeft, label }
}
