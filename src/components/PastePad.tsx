import { useState } from 'react'

// step 2: paste the Messenger message, tick lines when encoded
export default function PastePad() {
  const [text, setText] = useState('')
  const [done, setDone] = useState<number[]>([])

  // split the pasted text into lines
  const lines = text.split('\n').map((l) => l.trim())

  // tick or untick a line
  function toggle(index: number) {
    setDone(done.includes(index) ? done.filter((i) => i !== index) : [...done, index])
  }

  return (
    <div className="box">
      <h2>Step 2: Messenger Paste Pad</h2>
      <textarea
        rows={6}
        placeholder="Paste the Messenger order here"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setDone([])
        }}
      />
      <div>
        {lines.map(
          (line, i) =>
            line && (
              <div key={i} className={done.includes(i) ? 'hidden-item' : ''}>
                <label>
                  <input type="checkbox" checked={done.includes(i)} onChange={() => toggle(i)} />
                  {line}
                </label>
              </div>
            )
        )}
      </div>
    </div>
  )
}
