import { useState, useId } from 'react'
import { countries } from '../../utils/countries'
import theme, { componentStyles } from '../../theme'
import { Field, SaveButton } from '../common/ui'
import InstallBanner from '../standalone/InstallBanner'

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const selectStyle = { ...componentStyles.input, padding: '0 10px' }

export default function OnboardingModal({ onComplete }) {
  const [name, setName] = useState('')
  const [dob, setDob] = useState('')
  const [country, setCountry] = useState('')
  const id = useId()

  const canSubmit = name.trim() && dob.trim() && country.trim()

  const handleSubmit = () => {
    if (canSubmit) {
      onComplete({ name: name.trim(), dob: dob.trim(), country: country.trim() })
    }
  }

  return (
    <>
      <InstallBanner aboveNav={false} />
      <div style={{
        position: 'fixed',
        inset: 0,
        background: theme.colors.bgPrimary,
        zIndex: 1000,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: theme.spacing.lg,
        overflowY: 'auto'
      }}>
        <form
          className="card"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            handleSubmit()
          }}
          style={{ width: '100%', maxWidth: 420, padding: theme.spacing.xxl, boxShadow: 'var(--shadow-2)' }}
        >
          <h2 style={{ fontSize: theme.typography.h2, marginBottom: theme.spacing.sm }}>Get started</h2>
          <p style={{ fontSize: theme.typography.h6, color: 'var(--muted)', marginBottom: theme.spacing.xl }}>
            Tell us a little about you to set up your account.
          </p>

          <Field label="Your name" htmlFor={`${id}-name`}>
            <input
              id={`${id}-name`}
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              style={componentStyles.input}
            />
          </Field>

          <DateOfBirthField id={`${id}-dob`} value={dob} onChange={setDob} />

          <Field label="Country" htmlFor={`${id}-country`} hint="Sets the currency symbol you see.">
            <select
              id={`${id}-country`}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              style={{ ...selectStyle, padding: '0 14px', color: country ? 'var(--ink)' : 'var(--faint)' }}
            >
              <option value="">Choose your country</option>
              {countries.map(c => (
                <option key={c.code} value={c.name}>{c.name} ({c.currency} {c.currencyName})</option>
              ))}
            </select>
          </Field>

          <SaveButton onClick={handleSubmit} disabled={!canSubmit} label="Get started" savedLabel="Done" />
        </form>
      </div>
    </>
  )
}

// Day, month and year pickers: the value is 'YYYY-MM-DD' once all three are chosen.
function DateOfBirthField({ id, value, onChange }) {
  const currentYear = new Date().getFullYear()
  const [year, month, day] = value ? value.split('-') : ['', '', '']
  const [parts, setParts] = useState({ year, month, day })

  const update = (key, next) => {
    const merged = { ...parts, [key]: next }
    setParts(merged)
    if (merged.year && merged.month && merged.day) {
      const lastDay = new Date(Number(merged.year), Number(merged.month), 0).getDate()
      const safeDay = String(Math.min(Number(merged.day), lastDay)).padStart(2, '0')
      onChange(`${merged.year}-${merged.month}-${safeDay}`)
    } else {
      onChange('')
    }
  }

  const years = Array.from({ length: 100 }, (_, i) => currentYear - i)
  const daysInMonth = parts.year && parts.month ? new Date(Number(parts.year), Number(parts.month), 0).getDate() : 31
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)

  return (
    <Field label="Date of birth" htmlFor={`${id}-day`}>
      <div style={{ display: 'flex', gap: theme.spacing.sm }}>
        <select id={`${id}-day`} aria-label="Day" value={parts.day ? String(Number(parts.day)) : ''} onChange={(e) => update('day', e.target.value ? String(e.target.value).padStart(2, '0') : '')} style={{ ...selectStyle, flex: 1, minWidth: 0 }}>
          <option value="">Day</option>
          {days.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select aria-label="Month" value={parts.month} onChange={(e) => update('month', e.target.value)} style={{ ...selectStyle, flex: 2, minWidth: 0 }}>
          <option value="">Month</option>
          {months.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
        </select>
        <select aria-label="Year" value={parts.year} onChange={(e) => update('year', e.target.value)} style={{ ...selectStyle, flex: 1.3, minWidth: 0 }}>
          <option value="">Year</option>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
    </Field>
  )
}
