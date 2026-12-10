import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useIsPhone } from '../lib/useIsPhone'
import { useScrollLock } from '../lib/useScrollLock'
import Button from '../components/ui/Button'
import Hearts from './Hearts'
import { draw, moveBasket, newGame, step } from './game'
import type { Game } from './game'
import './minigame.css'

const BEST_KEY = 'catch-a-veggie-best'

export default function CatchAVeggie() {
  const phone = useIsPhone()
  const navigate = useNavigate()
  const boardRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const game = useRef<Game>(newGame())
  const keys = useRef({ left: false, right: false })
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready')
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [phaseNo, setPhaseNo] = useState(1)
  const [paused, setPaused] = useState(false)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY)) || 0)

  // bawal mag-scroll ang page sa likod habang nagpapalaro
  useScrollLock(phone || phase === 'playing')

  function pause() {
    keys.current.left = false
    keys.current.right = false
    setPaused(true)
  }

  useEffect(() => {
    const board = boardRef.current
    const canvas = canvasRef.current
    if (!board || !canvas) return
    // sinusukat ang board para kasya sa screen (pati pag ni-rotate ang phone)
    const fit = () => {
      const w = Math.round(board.clientWidth)
      const h = Math.round(board.clientHeight)
      if (!w || !h) return
      const dpr = window.devicePixelRatio || 1
      canvas.width = w * dpr
      canvas.height = h * dpr
      const ctx = canvas.getContext('2d')!
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const g = game.current
      g.w = w
      g.h = h
      moveBasket(g, g.basketX)
      draw(ctx, g)
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(board)
    return () => watch.disconnect()
  }, [phone])

  function start() {
    const g = game.current
    game.current = newGame(g.w, g.h)
    setScore(0)
    setLives(3)
    setPhaseNo(1)
    setPaused(false)
    setPhase('playing')
  }

  useEffect(() => {
    if (phase !== 'playing' || paused) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    let last = performance.now()
    let frame = 0

    // game loop: tumatakbo lang pag playing at hindi paused
    const loop = (now: number) => {
      const g = game.current
      const dt = Math.min(0.05, (now - last) / 1000) // clamp, para pag bumalik sa tab hindi tumalon ang lahat
      last = now

      if (keys.current.left) moveBasket(g, g.basketX - 330 * dt)
      if (keys.current.right) moveBasket(g, g.basketX + 330 * dt)

      step(g, dt)
      draw(ctx, g)
      setScore(g.score)
      setLives(g.lives)
      setPhaseNo(g.phase)

      if (g.over) {
        setBest((b) => {
          const next = Math.max(b, g.score)
          localStorage.setItem(BEST_KEY, String(next))
          return next
        })
        setPhase('over')
        return
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [phase, paused])

  useEffect(() => {
    if (phase !== 'playing') return
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k !== 'p' && k !== 'escape') return
      e.preventDefault()
      if (paused) setPaused(false)
      else pause()
    }
    // auto-pause pag lumipat ng tab
    const onHide = () => document.hidden && pause()
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [phase, paused])

  useEffect(() => {
    const set = (e: KeyboardEvent, down: boolean) => {
      const k = e.key.toLowerCase()
      if (k === 'arrowleft' || k === 'a') keys.current.left = down
      else if (k === 'arrowright' || k === 'd') keys.current.right = down
      else return
      e.preventDefault()
    }
    const onDown = (e: KeyboardEvent) => set(e, true)
    const onUp = (e: KeyboardEvent) => set(e, false)
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [])

  // sumusunod ang basket sa mouse o daliri
  function follow(e: React.PointerEvent<HTMLCanvasElement>) {
    if (phase !== 'playing' || paused) return
    const box = e.currentTarget.getBoundingClientRect()
    moveBasket(game.current, e.clientX - box.left)
  }

  const bar = (
    <div className="minigame-bar">
      {phone && (
        <Button variant="outline" onClick={() => navigate(-1)}>
          Exit
        </Button>
      )}
      <span>
        Score: <strong>{score}</strong>
      </span>
      <span className="lives">
        Lives: <Hearts lives={lives} />
      </span>
      <span>Phase {phaseNo}</span>
      <span>Best: {best}</span>
      {phase === 'playing' && !paused && (
        <Button variant="outline" onClick={pause}>
          Pause
        </Button>
      )}
    </div>
  )

  const board = (
    <div className="minigame-board">
      <div className="minigame-field" ref={boardRef}>
        {!phone && bar}
        <canvas
          ref={canvasRef}
          onPointerMove={follow}
          onPointerDown={follow}
          aria-label="Catch a Veggie game board"
        />

        {(phase !== 'playing' || paused) && (
          <div className="minigame-cover">
            {phase === 'over' && (
              <>
                <h2>Game over</h2>
                <p>You scored {score}.</p>
              </>
            )}
            {phase === 'ready' && <h2>Ready?</h2>}
            {paused ? (
              <>
                <h2>Paused</h2>
                <Button onClick={() => setPaused(false)}>Resume</Button>
                <Button variant="outline" onClick={start}>
                  Restart
                </Button>
              </>
            ) : (
              <Button onClick={start}>{phase === 'over' ? 'Play again' : 'Start'}</Button>
            )}
          </div>
        )}
      </div>
    </div>
  )

  // sa phone, full screen ang game
  if (phone) {
    return (
      <div className="minigame-full">
        {bar}
        {board}
      </div>
    )
  }

  return (
    <div className="minigame-page">
      <h1>Catch a Veggie</h1>
      {board}
    </div>
  )
}
