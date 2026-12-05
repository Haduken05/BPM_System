import { createClient } from '@supabase/supabase-js'

// get keys from .env (new name or old name both work)
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined

// stays null until .env is filled in
export const supabase = url && key ? createClient(url, key) : null
