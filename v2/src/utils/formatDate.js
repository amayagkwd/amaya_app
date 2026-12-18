export function formatDate(dateStr) {
  const date = new Date(dateStr)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  
  if (date.toDateString() === today.toDateString()) {
    return 'Today'
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday'
  }
  
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function getMonthYear(date) {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export function getGreeting(name) {
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  return { greeting, name }
}

/**
 * Today as 'YYYY-MM-DD', in the device's local time.
 * (toISOString() gives the UTC date, which is the previous day for India
 * between midnight and 05:30, so it can't be used for dates the user picks.)
 */
export function todayKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** A date's month as 'YYYY-MM', in local time */
export function monthKeyOf(date = new Date()) {
  return todayKey(date).slice(0, 7)
}

export function getTodayDate() {
  return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
}
