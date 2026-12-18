/**
 * Supabase Client Configuration
 * 
 * Centralized Supabase client instance for the entire application.
 * Uses environment variables for secure credential management.
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env file.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Keeps the sign-in token in the browser so you stay signed in after a refresh.
    // Only the token is stored. Your data is always read from Supabase.
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
})
