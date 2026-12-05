import { getDb } from './queries'
import { canStartToday } from './cycleDates'

// start a new cycle (it starts today, only allowed on a Thursday)
export async function startCycle(): Promise<string | null> {
  if (!canStartToday()) return 'A cycle can only be started on a Thursday.'
  const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD
  const { error } = await getDb().from('cycles').insert({ week_start: today })
  if (!error) return null
  // 23505 = an open cycle already exists
  if (error.code === '23505') return 'A cycle is already open.'
  return error.message
}

// close a cycle (orders and harvest stay saved, Analytics can still read them)
export async function closeCycle(id: string): Promise<string | null> {
  const { error } = await getDb()
    .from('cycles')
    .update({ status: 'closed', closed_at: new Date().toISOString() })
    .eq('id', id)
  return error ? error.message : null
}
