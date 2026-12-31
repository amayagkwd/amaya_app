// Tracks whether the last change was saved. Shown in the top bar so a failed save is never silent.
import { useSyncExternalStore } from 'react'

let state = { status: 'idle', pending: 0, message: '' } // idle | saving | saved | failed
const listeners = new Set()
let savedTimer = null

function set(next) {
  state = next
  listeners.forEach((l) => l())
}

export function beginSave() {
  clearTimeout(savedTimer)
  set({ status: 'saving', pending: state.pending + 1, message: '' })
}

export function finishSave() {
  const pending = Math.max(0, state.pending - 1)
  if (pending > 0) return set({ ...state, pending })
  set({ status: 'saved', pending: 0, message: '' })
  savedTimer = setTimeout(() => set({ status: 'idle', pending: 0, message: '' }), 2500)
}

export function failSave(message = 'Your last change was not saved.') {
  clearTimeout(savedTimer)
  set({ status: 'failed', pending: Math.max(0, state.pending - 1), message })
}

export function clearSaveStatus() {
  set({ status: 'idle', pending: 0, message: '' })
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSaveStatus() {
  return useSyncExternalStore(subscribe, () => state)
}
