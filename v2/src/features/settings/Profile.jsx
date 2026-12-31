import { useState } from 'react'
import { LuPencil, LuCheck } from 'react-icons/lu'
import { useAuth } from '../../contexts/AuthContext'
import theme, { componentStyles } from '../../theme'
import * as DataRepository from '../../repositories/dataRepository'
import { Button, SaveButton, SectionTitle } from '../common/ui'
import { showToast } from '../common/Toast'

export default function Profile({ data, updateStore }) {
  const { user } = useAuth()
  const [saved, setSaved] = useState({})
  const [editing, setEditing] = useState(null)
  const [editValues, setEditValues] = useState({})

  const handleEdit = (field) => {
    setEditing(field)
    setEditValues({ [field]: data.profile[field] })
  }

  const handleSave = async (field) => {
    const updatedProfile = { ...data.profile, [field]: editValues[field] }

    // Save to Supabase
    try {
      await DataRepository.updateProfile(updatedProfile)
    } catch (error) {
      console.error('Error updating profile in Supabase:', error)
    }

    updateStore(current => ({
      ...current,
      profile: updatedProfile
    }))
    setEditing(null)
    setSaved({ ...saved, [field]: true })
    setTimeout(() => setSaved(s => ({ ...s, [field]: false })), 1000)
    showToast('Profile updated', 'success')
  }

  const handleCancel = () => {
    setEditing(null)
    setEditValues({})
  }

  const name = data.profile.name || ''
  const initial = name.trim().charAt(0).toUpperCase() || (user?.email || '?').charAt(0).toUpperCase()

  return (
    <div style={componentStyles.pageContainer}>
      <h2 style={componentStyles.pageHeader}>Profile</h2>

      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.lg, padding: theme.spacing.lg }}>
        <span
          aria-hidden="true"
          style={{
            display: 'grid',
            placeItems: 'center',
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'var(--accent)',
            color: 'var(--accent-ink)',
            fontFamily: theme.typography.fontFamilyHeading,
            fontSize: theme.typography.h2,
            fontWeight: 600,
            flexShrink: 0
          }}
        >
          {initial}
        </span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: theme.typography.fontFamilyHeading, fontSize: theme.typography.h3, fontWeight: 600, color: 'var(--ink)', overflowWrap: 'anywhere' }}>
            {name || 'Your profile'}
          </div>
          {user && <div style={{ fontSize: theme.typography.bodySmall, color: 'var(--muted)', overflowWrap: 'anywhere' }}>{user.email}</div>}
        </div>
      </div>

      <SectionTitle>Personal details</SectionTitle>
      <div className="card" style={{ overflow: 'hidden' }}>
        <ProfileField
          first
          label="Name"
          value={data.profile.name}
          isEditing={editing === 'name'}
          editValue={editValues.name}
          onEditValueChange={(val) => setEditValues({ ...editValues, name: val })}
          onEdit={() => handleEdit('name')}
          onSave={() => handleSave('name')}
          onCancel={handleCancel}
          saved={saved.name}
        />

        <ProfileField
          label="Date of birth"
          value={data.profile.dob}
          isEditing={editing === 'dob'}
          editValue={editValues.dob}
          onEditValueChange={(val) => setEditValues({ ...editValues, dob: val })}
          onEdit={() => handleEdit('dob')}
          onSave={() => handleSave('dob')}
          onCancel={handleCancel}
          saved={saved.dob}
          type="date"
          displayValue={data.profile.dob ? new Date(data.profile.dob).toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' }) : data.profile.dob}
        />

        <ProfileField
          label="Country"
          value={data.profile.country}
          isEditing={editing === 'country'}
          editValue={editValues.country}
          onEditValueChange={(val) => setEditValues({ ...editValues, country: val })}
          onEdit={() => handleEdit('country')}
          onSave={() => handleSave('country')}
          onCancel={handleCancel}
          saved={saved.country}
        />
      </div>

    </div>
  )
}

function ProfileField({ label, value, isEditing, editValue, onEditValueChange, onEdit, onSave, onCancel, saved, type = 'text', displayValue, first }) {
  const inputId = `profile-${label.replace(/\s+/g, '-').toLowerCase()}`
  return (
    <div style={{ padding: theme.spacing.lg, borderTop: first ? 'none' : '1px solid var(--rule)', background: isEditing ? 'var(--surface-2)' : 'transparent' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
        <div style={{ minWidth: 0 }}>
          <label htmlFor={isEditing ? inputId : undefined} className="field-label" style={{ marginBottom: 2 }}>
            {label}
          </label>
          {!isEditing && (
            <div style={{ fontSize: theme.typography.h5, fontWeight: 500, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: theme.spacing.sm }}>
              <span style={{ overflowWrap: 'anywhere' }}>{displayValue || value || 'Not set'}</span>
              {saved && (
                <span className="chip chip--income" style={{ gap: 4 }}>
                  <LuCheck size={12} aria-hidden="true" />
                  Saved
                </span>
              )}
            </div>
          )}
        </div>
        {!isEditing && (
          <button type="button" className="icon-btn" onClick={onEdit} aria-label={`Edit ${label.toLowerCase()}`}>
            <LuPencil size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {isEditing && (
        <div style={{ marginTop: theme.spacing.xs }}>
          <input
            id={inputId}
            type={type}
            value={editValue ?? ''}
            onChange={(e) => onEditValueChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && onCancel()}
            autoFocus
            style={{ ...componentStyles.input, marginBottom: theme.spacing.md, boxSizing: 'border-box' }}
          />
          <div style={{ display: 'flex', gap: theme.spacing.sm }}>
            <SaveButton onClick={onSave} disabled={!String(editValue ?? '').trim()} />
            <Button variant="secondary" block onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
