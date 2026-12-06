type Props = {
  label: string
  value: string | number
}

// a big number with a small title above it
export default function Stat({ label, value }: Props) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  )
}
