// the saved draft of the New Order page (survives a refresh)
export const DRAFT_KEY = 'bpm-new-order-draft'

export type Draft = {
  cycleId: string | null
  sukiId: string | null
  quantities: Record<string, number>
  isPahabol: boolean
  locked: string[]
  padText: string
  padDone: number[]
}

// read the saved draft (nothing saved or broken = an empty draft)
export function readDraft(): Draft {
  const empty: Draft = {
    cycleId: null,
    sukiId: null,
    quantities: {},
    isPahabol: false,
    locked: [],
    padText: '',
    padDone: [],
  }
  try {
    const saved = localStorage.getItem(DRAFT_KEY)
    return saved ? { ...empty, ...JSON.parse(saved) } : empty
  } catch {
    return empty
  }
}
