/**
 * Backup and restore for the Settings screen.
 * Works from the data read from Supabase. Nothing is read from or written to browser storage.
 */

import * as DataRepository from '../repositories/dataRepository'

/** Download the current data as a JSON backup file */
export async function exportData() {
  const data = await DataRepository.refreshCache()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'amaya_backup.json'
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Restore from a JSON backup file. The backup is saved to Supabase in full.
 * @param {File} file
 * @param {(success: boolean, data: object|null) => void} callback
 */
export function importData(file, callback) {
  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      const imported = JSON.parse(e.target.result)
      await DataRepository.saveData(imported)
      callback(true, imported)
    } catch (error) {
      console.error('Import failed:', error)
      callback(false, null)
    }
  }
  reader.readAsText(file)
}
