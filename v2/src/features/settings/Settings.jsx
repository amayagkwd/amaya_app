import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { LuUser, LuTags, LuTarget, LuBell, LuTrendingUp, LuDatabase, LuChevronRight, LuChevronDown, LuDownload, LuUpload, LuLogOut } from 'react-icons/lu'
import { useAuth } from '../../contexts/AuthContext'
import { exportData, importData } from '../../store'
import theme, { componentStyles } from '../../theme'
import * as DataRepository from '../../repositories/dataRepository'
import { Button, SectionTitle, confirmDialog } from '../common/ui'
import { showToast } from '../common/Toast'

const rowStyle = {
  width: '100%',
  minHeight: 64,
  padding: `${theme.spacing.md} ${theme.spacing.lg}`,
  background: 'transparent',
  border: 'none',
  color: 'var(--ink)',
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.md,
  textAlign: 'left'
}

const dividerStyle = { borderTop: '1px solid var(--rule)' }

function IconTile({ icon: Icon }) {
  return (
    <span
      aria-hidden="true"
      style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: theme.borderRadius.sm, background: 'var(--surface-3)', color: 'var(--ink-2)', flexShrink: 0 }}
    >
      <Icon size={20} strokeWidth={1.75} />
    </span>
  )
}

function RowText({ title, description }) {
  return (
    <span style={{ flex: 1, minWidth: 0 }}>
      <span style={{ display: 'block', fontSize: theme.typography.h5, fontWeight: 600, color: 'var(--ink)' }}>{title}</span>
      <span style={{ display: 'block', fontSize: theme.typography.bodySmall, color: 'var(--muted)', marginTop: 2, lineHeight: 1.35 }}>{description}</span>
    </span>
  )
}

function LinkRow({ icon, title, description, onClick, first }) {
  return (
    <button type="button" onClick={onClick} className="settings-row" style={{ ...rowStyle, ...(first ? null : dividerStyle), cursor: 'pointer' }}>
      <IconTile icon={icon} />
      <RowText title={title} description={description} />
      <LuChevronRight size={20} aria-hidden="true" style={{ color: 'var(--faint)', flexShrink: 0 }} />
    </button>
  )
}

/** An accessible switch: 44px tall target, accent when on. */
function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      style={{ display: 'grid', alignItems: 'center', width: 52, height: 44, background: 'transparent', border: 'none', padding: 0, flexShrink: 0 }}
    >
      <span
        style={{
          position: 'relative',
          width: 48,
          height: 28,
          borderRadius: 14,
          background: checked ? 'var(--accent)' : 'var(--surface-3)',
          border: `1px solid ${checked ? 'var(--accent)' : 'var(--rule-strong)'}`,
          transition: theme.transitions.normal,
          boxSizing: 'border-box'
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 3,
            left: 3,
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: checked ? 'var(--accent-ink)' : 'var(--surface)',
            boxShadow: 'var(--shadow-1)',
            transform: checked ? 'translateX(20px)' : 'translateX(0)',
            transition: 'transform var(--dur-short) var(--ease-out)'
          }}
        />
      </span>
    </button>
  )
}

export default function Settings({ data, updateStore }) {
  const [dataManagementOpen, setDataManagementOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const fileInputRef = useRef(null)
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    const confirmed = await confirmDialog({
      title: 'Log out?',
      message: 'You will need to sign in again to see your data on this device.',
      confirmLabel: 'Log out',
      destructive: true
    })
    if (!confirmed) return

    setLoggingOut(true)
    try {
      await signOut()
    } catch (error) {
      console.error('Logout error:', error)
      showToast('Failed to log out. Please try again.', 'error')
      setLoggingOut(false)
    }
  }

  const predictOn = data.settings?.predictMonthEnd || false

  const handlePredictChange = async (checked) => {
    const updatedSettings = {
      ...data.settings,
      predictMonthEnd: checked
    }

    // Save to Supabase
    try {
      await DataRepository.updateSettings(updatedSettings)
    } catch (error) {
      console.error('Error updating predictMonthEnd in Supabase:', error)
    }

    updateStore(current => ({
      ...current,
      settings: updatedSettings
    }))
    showToast(checked ? 'Month end predictions are on' : 'Month end predictions are off', 'success')
  }

  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleFileSelect = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.type !== 'application/json') {
      showToast('Please choose a JSON backup file.', 'error')
      resetFileInput()
      return
    }
    const confirmed = await confirmDialog({
      title: 'Replace all data?',
      message: 'All your current data will be permanently replaced with the data in this backup. This cannot be undone.',
      confirmLabel: 'Replace data',
      destructive: true
    })
    if (!confirmed) {
      resetFileInput()
      return
    }
    importData(file, (success, importedData) => {
      if (success) {
        updateStore(importedData)
        window.location.reload()
      } else {
        showToast('Could not import this file. Your data has not been changed.', 'error')
        resetFileInput()
      }
    })
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await exportData()
      showToast('Backup downloaded', 'success')
    } catch (error) {
      console.error('Export failed:', error)
      showToast('Could not export your data. Please try again.', 'error')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div style={componentStyles.pageContainer}>
      <h2 style={componentStyles.pageHeader}>Settings</h2>

      <SectionTitle style={{ marginTop: 0 }}>Account</SectionTitle>
      <div className="card" style={{ overflow: 'hidden' }}>
        <LinkRow first icon={LuUser} title="Profile" description="Your name, date of birth and country" onClick={() => navigate('/profile')} />
        <LinkRow icon={LuTags} title="Categories" description="Income and expense categories" onClick={() => navigate('/setup')} />
      </div>

      <SectionTitle>Money</SectionTitle>
      <div className="card" style={{ overflow: 'hidden' }}>
        <LinkRow first icon={LuTarget} title="Monthly budget" description="Spending limit or balance to keep" onClick={() => navigate('/budget-setup')} />
        <LinkRow icon={LuBell} title="Reminders" description="Spending alerts and notifications" onClick={() => navigate('/reminders')} />
        <div style={{ ...rowStyle, ...dividerStyle }}>
          <IconTile icon={LuTrendingUp} />
          <RowText title="Predict month end" description="Forecast the month end" />
          <Switch checked={predictOn} onChange={handlePredictChange} label="Predict month end projections" />
        </div>
      </div>

      <SectionTitle>Data</SectionTitle>
      <div className="card" style={{ overflow: 'hidden' }}>
        <button
          type="button"
          onClick={() => setDataManagementOpen(!dataManagementOpen)}
          aria-expanded={dataManagementOpen}
          className="settings-row"
          style={{ ...rowStyle, cursor: 'pointer' }}
        >
          <IconTile icon={LuDatabase} />
          <RowText title="Data management" description="Export or import a backup" />
          <LuChevronDown
            size={20}
            aria-hidden="true"
            style={{ color: 'var(--faint)', flexShrink: 0, transform: dataManagementOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: theme.transitions.normal }}
          />
        </button>

        {dataManagementOpen && (
          <div style={{ ...dividerStyle, padding: theme.spacing.lg, background: 'var(--surface-2)' }}>
            <p style={{ margin: `0 0 ${theme.spacing.md}`, fontSize: theme.typography.bodySmall, color: 'var(--muted)' }}>
              Export saves all your accounts, categories and transactions to a file on this device.
            </p>
            <Button variant="primary" block onClick={handleExport} loading={exporting}>
              <LuDownload size={18} aria-hidden="true" />
              Export data
            </Button>

            <p style={{ margin: `${theme.spacing.xl} 0 ${theme.spacing.md}`, fontSize: theme.typography.bodySmall, color: 'var(--muted)' }}>
              Import restores a backup file. It replaces everything you have now, so you will be asked to confirm first.
            </p>
            <input ref={fileInputRef} type="file" accept="application/json" onChange={handleFileSelect} style={{ display: 'none' }} />
            <Button variant="secondary" block onClick={() => fileInputRef.current?.click()}>
              <LuUpload size={18} aria-hidden="true" />
              Import data
            </Button>
          </div>
        )}
      </div>

      {/* Log out stands on its own at the end of the page */}
      <div className="card" style={{ overflow: 'hidden', marginTop: theme.spacing.xl }}>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="settings-row"
          style={{ ...rowStyle, minHeight: 56, justifyContent: 'center', gap: theme.spacing.sm, cursor: loggingOut ? 'default' : 'pointer', color: 'var(--expense)', fontFamily: 'inherit', fontSize: theme.typography.body, fontWeight: 600 }}
        >
          {loggingOut ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} aria-hidden="true" /> : <LuLogOut size={18} aria-hidden="true" />}
          {loggingOut ? 'Logging out…' : 'Log out'}
        </button>
      </div>
    </div>
  )
}
