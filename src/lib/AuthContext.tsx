import { createContext, useContext, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'

type AuthValue = {
  session: Session | null
  loading: boolean
  role: string | null
  profileStatus: 'loading' | 'ready' | 'error' // reading the role: loading, done, or could not read it
  firstName: string
  lastName: string
  username: string // what they type to log in ('' = none yet)
  displayName: string // "First Last", or the email when no name is saved yet
  reloadProfile: () => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue>({
  session: null,
  loading: true,
  role: null,
  profileStatus: 'loading',
  firstName: '',
  lastName: '',
  username: '',
  displayName: '',
  reloadProfile: () => {},
  signOut: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState<string | null>(null)
  const [profileStatus, setProfileStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [username, setUsername] = useState('')
  const [profileTick, setProfileTick] = useState(0) // change it to load the profile again
  const queryClient = useQueryClient()

  // get current login and listen for login / logout
  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      // logged out: forget all saved data
      if (!s) queryClient.clear()
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  // get role (staff or admin) of the logged in user
  useEffect(() => {
    if (!supabase || !session) {
      setRole(null)
      setFirstName('')
      setLastName('')
      setUsername('')
      return
    }
    setProfileStatus('loading')
    supabase
      .from('profiles')
      .select('role, first_name, last_name, username')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        // show the real problem in the browser console
        if (error) console.error('Could not read role:', error.message)
        setRole(data?.role ?? null)
        setFirstName(data?.first_name ?? '')
        setLastName(data?.last_name ?? '')
        setUsername(data?.username ?? '')
        // no role (a problem or no profile row) = we can not tell what this person may see
        setProfileStatus(error || !data?.role ? 'error' : 'ready')
      })
  }, [session, profileTick])

  // the name to show: "First Last", or the email if no name yet
  const fullName = (firstName + ' ' + lastName).trim()
  const displayName = fullName || session?.user.email || ''

  async function signOut() {
    await supabase?.auth.signOut()
    queryClient.clear()
    localStorage.removeItem('bpm-cache') // remove the saved copy too
    localStorage.removeItem('bpm-new-order-draft') // and the unfinished order
  }

  return (
    <AuthContext.Provider value={{
        session,
        loading,
        role,
        profileStatus,
        firstName,
        lastName,
        username,
        displayName,
        reloadProfile: () => setProfileTick((n) => n + 1),
        signOut,
      }}>
      {children}
    </AuthContext.Provider>
  )
}

// use this in any component to get the login info
export function useAuth() {
  return useContext(AuthContext)
}
