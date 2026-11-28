import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './supabase'

export type AuthStatus =
  | 'loading'
  | 'unavailable'
  | 'anonymous'
  | 'authenticated'

type AuthContextValue = {
  status: AuthStatus
  session: Session | null
  user: User | null
  email: string | null
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<{ error?: string; needsConfirmation?: boolean }>
  signOut: () => Promise<{ error?: string }>
  resetPassword: (email: string) => Promise<{ error?: string }>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function authRedirectTo(): string {
  const base = import.meta.env.BASE_URL || '/'
  const path = `${base}compte`.replace(/\/{2,}/g, '/')
  return `${window.location.origin}${path}`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let cancelled = false
    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return
      setSession(data.session)
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setLoading(false)
    })

    return () => {
      cancelled = true
      sub.subscription.unsubscribe()
    }
  }, [])

  const unavailableMsg =
    'La synchronisation n’est pas disponible pour le moment.'

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: unavailableMsg }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? { error: error.message } : {}
  }, [])

  const signUp = useCallback(
    async (email: string, password: string, displayName?: string) => {
      if (!supabase) return { error: unavailableMsg }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: authRedirectTo(),
          data: displayName ? { display_name: displayName } : undefined,
        },
      })
      if (error) return { error: error.message }
      const needsConfirmation = !data.session
      return { needsConfirmation }
    },
    [],
  )

  const signOut = useCallback(async () => {
    if (!supabase) return { error: unavailableMsg }
    const { error } = await supabase.auth.signOut()
    return error ? { error: error.message } : {}
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) return { error: unavailableMsg }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: authRedirectTo(),
    })
    return error ? { error: error.message } : {}
  }, [])

  const status: AuthStatus = !isSupabaseConfigured
    ? 'unavailable'
    : loading
      ? 'loading'
      : session
        ? 'authenticated'
        : 'anonymous'

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      user: session?.user ?? null,
      email: session?.user?.email ?? null,
      signIn,
      signUp,
      signOut,
      resetPassword,
    }),
    [status, session, signIn, signUp, signOut, resetPassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth doit être utilisé dans AuthProvider')
  }
  return ctx
}
