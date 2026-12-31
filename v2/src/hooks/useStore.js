import { useState, useCallback, useEffect, useRef } from 'react'
import * as DataRepository from '../repositories/dataRepository'
import { useAuth } from '../contexts/AuthContext'
import { beginSave, finishSave, failSave } from '../store/saveStatus'
import { showToast } from '../features/common/Toast'

/**
 * The data the screens use. Loaded from Supabase only (nothing in browser storage).
 * Every change is saved to Supabase, then the data is read again so the
 * month-by-month balances always match the transactions.
 */
export function useStore() {
  const [data, setDataState] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const dataRef = useRef(null)

  const setData = useCallback((next) => {
    dataRef.current = next
    setDataState(next)
  }, [])

  const { user } = useAuth()

  // Load once someone is signed in. Before sign-in there is nothing to load,
  // so the sign-in screen shows straight away.
  // A new user's profile may appear a moment after sign-up, so retry until it does.
  useEffect(() => {
    if (!user) {
      setData(null)
      setLoading(false)
      return
    }

    let cancelled = false
    let timer = null
    setLoading(true)

    async function load(attempt) {
      try {
        const loaded = await DataRepository.loadData()
        if (cancelled) return
        setData(loaded)
        if (!loaded.profile && attempt < 20) {
          timer = setTimeout(() => load(attempt + 1), 1500)
          return
        }
      } catch (error) {
        console.error('Error loading data:', error)
        if (!cancelled) setLoadError(error)
      }
      if (!cancelled) setLoading(false)
    }

    load(0)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [user, setData])

  // Keep in step with the database every 30 seconds (signed-in users only)
  useEffect(() => {
    if (!user) return
    const interval = setInterval(async () => {
      try {
        const fresh = await DataRepository.refreshCache()
        if (fresh && fresh.profile) setData(fresh)
      } catch (error) {
        console.error('Background refresh failed:', error)
      }
    }, 30000)
    return () => clearInterval(interval)
  }, [user, setData])

  const updateStore = useCallback(
    (updater) => {
      const current = dataRef.current
      const updated = typeof updater === 'function' ? updater(current) : updater
      setData(updated)

      beginSave()
      DataRepository.saveData(updated)
        .then(() => DataRepository.refreshCache())
        .then((fresh) => {
          if (fresh && fresh.profile) setData(fresh)
          finishSave()
        })
        .catch((error) => {
          console.error('Error saving to Supabase:', error)
          failSave('Your last change was not saved. Check your connection and try again.')
          showToast('Your last change was not saved. Check your connection and try again.', 'error')
        })
    },
    [setData]
  )

  return [data, updateStore, loading, loadError]
}
