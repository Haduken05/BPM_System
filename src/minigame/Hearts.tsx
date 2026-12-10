import { useEffect, useRef, useState } from 'react'

// Pulang hearts. Pag nawalan ng buhay, may pop animation; pag may bago, pop-in.
export default function Hearts({ lives }: { lives: number }) {
  const before = useRef(lives)
  const [popping, setPopping] = useState<number[]>([])
  const [fresh, setFresh] = useState<number | null>(null)

  useEffect(() => {
    const was = before.current
    before.current = lives
    if (lives < was) {
      const lost = Array.from({ length: was - lives }, (_, i) => lives + i)
      setPopping((p) => [...p, ...lost])
      const timer = setTimeout(() => setPopping((p) => p.filter((s) => !lost.includes(s))), 500)
      return () => clearTimeout(timer)
    }
    if (lives > was) {
      setFresh(lives - 1)
      const timer = setTimeout(() => setFresh(null), 500)
      return () => clearTimeout(timer)
    }
  }, [lives])

  const slots = Math.max(lives, ...popping.map((s) => s + 1), 0)
  return (
    <span className="hearts" aria-label={lives + ' lives'}>
      {Array.from({ length: slots }, (_, i) =>
        i < lives ? (
          <span key={i} className={'heart' + (i === fresh ? ' heart-new' : '')}>
            ♥
          </span>
        ) : (
          <span key={i} className="heart heart-pop">
            ♥
          </span>
        ),
      )}
    </span>
  )
}
