import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState(null)

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null)
      return null
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, department_id, student_identifier')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      setAuthError(error.message)
      setProfile(null)
      return null
    }

    if (!data) {
      setAuthError('User profile not found. Please contact an administrator.')
      setProfile(null)
      return null
    }

    setAuthError(null)
    setProfile(data)
    return data
  }, [])

  useEffect(() => {
    let isMounted = true

    async function initAuth() {
      setLoading(true)
      const { data, error } = await supabase.auth.getSession()

      if (!isMounted) return

      if (error) {
        setAuthError(error.message)
        setSession(null)
        setProfile(null)
        setLoading(false)
        return
      }

      const currentSession = data?.session ?? null
      setSession(currentSession)

      if (currentSession?.user) {
        await fetchProfile(currentSession.user.id)
      } else {
        setProfile(null)
      }

      if (isMounted) {
        setLoading(false)
      }
    }

    initAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return

      setSession(nextSession)

      if (nextSession?.user) {
        setLoading(true)
        fetchProfile(nextSession.user.id).finally(() => {
          if (isMounted) setLoading(false)
        })
      } else {
        setProfile(null)
        setAuthError(null)
        setLoading(false)
      }
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [fetchProfile])

  const signIn = useCallback(async (email, password) => {
    setAuthError(null)
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) {
      setAuthError(error.message)
      return { error }
    }
    return { data }
  }, [])

  const signUp = useCallback(async (email, password, fullName) => {
    setAuthError(null)
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    })
    if (error) {
      setAuthError(error.message)
      return { error }
    }
    return { data }
  }, [])

  const signOut = useCallback(async () => {
    setAuthError(null)
    const { error } = await supabase.auth.signOut()
    if (error) {
      setAuthError(error.message)
      return { error }
    }
    setSession(null)
    setProfile(null)
    return {}
  }, [])

  const role =
    profile?.role === 'admin'
      ? 'admin'
      : profile?.role === 'student'
        ? 'student'
        : null

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      role,
      isAdmin: role === 'admin',
      isStudent: role === 'student',
      loading,
      authError,
      signIn,
      signUp,
      signOut,
      refreshProfile: () => fetchProfile(session?.user?.id),
    }),
    [session, profile, role, loading, authError, signIn, signUp, signOut, fetchProfile]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
