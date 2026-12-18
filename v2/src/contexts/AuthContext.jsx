/**
 * Authentication Context
 *
 * Provides authentication state and methods throughout the app.
 * Handles Supabase auth session management.
 *
 * Sign-up stores the person's details on the sign-in account (user metadata).
 * Once they are signed in, ensureProfile() creates their profile and settings
 * rows from those details if they don't exist yet. This works whether or not
 * email confirmation is required.
 */

import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../config/supabase'

const AuthContext = createContext({})

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

/**
 * Create the profile and user_settings rows for a signed-in user,
 * if they don't exist yet. Safe to call on every sign-in.
 */
async function ensureProfile(user) {
  const { data: existing, error: lookupError } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()

  if (lookupError) throw lookupError
  if (existing) return

  const meta = user.user_metadata || {}
  const name = meta.name
  const dateOfBirth = meta.date_of_birth || meta.dob
  const country = meta.country || 'India'

  // Without these details the profile can't be created yet
  if (!name || !dateOfBirth) return

  const { error: profileError } = await supabase
    .from('profiles')
    .insert([{ id: user.id, name, date_of_birth: dateOfBirth, country }])

  if (profileError) throw profileError

  const { error: settingsError } = await supabase
    .from('user_settings')
    .insert([{ user_id: user.id, user_name: name }])

  if (settingsError) throw settingsError
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  // Make sure a signed-in user has their profile and settings rows
  useEffect(() => {
    if (!user) return
    ensureProfile(user).catch(error => {
      console.error('Profile setup failed:', error)
    })
  }, [user])

  const signUp = async (email, password, profile) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: profile.name,
          date_of_birth: profile.dob,
          country: profile.country
        }
      }
    })

    if (error) throw error

    // If email confirmation is required there is no session yet.
    // The profile is created on the first sign-in after confirming.
    if (!data.session) {
      throw new Error('Please check your email to confirm your account before signing in.')
    }

    return data
  }

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) throw error
    return data
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  const value = {
    user,
    loading,
    signUp,
    signIn,
    signOut
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
