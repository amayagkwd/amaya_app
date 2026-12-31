import { useState, useEffect } from 'react'
import { LuPlus, LuPencil, LuTrash2, LuUndo2, LuTriangleAlert, LuChevronDown, LuTags } from 'react-icons/lu'
import uuidv4 from '../../utils/uuid'
import theme from '../../theme'
import * as DataRepository from '../../repositories/dataRepository'
import { Button, SaveButton, EmptyState } from '../common/ui'
import { showToast } from '../common/Toast'

export default function CategoriesPanel({ data, updateStore, autoOpenType }) {
  const [activeAddSection, setActiveAddSection] = useState(null)
  const [deleteWarning, setDeleteWarning] = useState(null)
  const [deleteTransactions, setDeleteTransactions] = useState(null)
  
  useEffect(() => {
    if (autoOpenType) {
      setActiveAddSection(autoOpenType)
    }
  }, [autoOpenType])
  
  const incomeCategories = data.payments.categories.filter(c => c.type === 'income')
  const expenseCategories = data.payments.categories.filter(c => c.type === 'expense')
  
  const hasTransactions = (categoryId) => {
    return data.payments.transactions.some(t => t.categoryId === categoryId)
  }
  
  const handleDeleteClick = (category) => {
    setDeleteWarning(category)
    setDeleteTransactions(null)
  }
  
  const handleConfirmDelete = async () => {
    if (deleteWarning && deleteTransactions !== null) {
      const categoryToDelete = deleteWarning
      
      // Soft delete category in Supabase
      try {
        await DataRepository.deleteCategory(categoryToDelete.id, !deleteTransactions)
        
        if (deleteTransactions) {
          // Delete each related transaction from Supabase
          const relatedTxIds = data.payments.transactions
            .filter(t => t.categoryId === categoryToDelete.id)
            .map(t => t.id)
          await Promise.all(relatedTxIds.map(id => DataRepository.deleteTransaction(id)))
        }
      } catch (error) {
        console.error('Error deleting category from Supabase:', error)
      }

      updateStore(current => {
        // Mark category as deleted (soft delete)
        const updatedCategories = current.payments.categories.map(c =>
          c.id === categoryToDelete.id
            ? { ...c, isDeleted: true, keepTransactionsOnDelete: !deleteTransactions, deletedAt: new Date().toISOString() }
            : c
        )
        
        const updatedTransactions = deleteTransactions 
          ? current.payments.transactions.filter(t => t.categoryId !== categoryToDelete.id)
          : current.payments.transactions
        
        return {
          ...current,
          payments: {
            ...current.payments,
            categories: updatedCategories,
            transactions: updatedTransactions,
            // previousCategories is now deprecated - using isDeleted flag
            previousCategories: current.payments.previousCategories || []
          }
        }
      })
      
      setDeleteWarning(null)
      setDeleteTransactions(null)
    }
  }
  
  const handleRename = async (id, newName) => {
    // Update in Supabase
    try {
      const category = data.payments.categories.find(c => c.id === id)
      if (category) {
        await DataRepository.updateCategory(id, { ...category, name: newName })
      }
    } catch (error) {
      console.error('Error renaming category in Supabase:', error)
    }

    updateStore(current => ({
      ...current,
      payments: {
        ...current.payments,
        categories: current.payments.categories.map(c =>
          c.id === id ? { ...c, name: newName } : c
        )
      }
    }))
  }
  
  const toggleClassification = async (id) => {
    const category = data.payments.categories.find(c => c.id === id)
    const newClassification = category?.classification === 'need' ? 'want' : 'need'

    // Update in Supabase
    try {
      if (category) {
        await DataRepository.updateCategory(id, { ...category, classification: newClassification })
      }
    } catch (error) {
      console.error('Error updating category classification in Supabase:', error)
    }

    updateStore(current => ({
      ...current,
      payments: {
        ...current.payments,
        categories: current.payments.categories.map(c =>
          c.id === id ? { ...c, classification: newClassification } : c
        )
      }
    }))
  }
  
  const confirmDeleteAndNotify = async () => {
    const name = deleteWarning?.name
    await handleConfirmDelete()
    if (name) showToast(`${name} deleted`, 'success')
  }

  const closeDeleteWarning = () => {
    setDeleteWarning(null)
    setDeleteTransactions(null)
  }

  return (
    <div>
      <CategorySection
        title="Income"
        categories={incomeCategories}
        onDeleteClick={handleDeleteClick}
        onRename={handleRename}
        hasTransactions={hasTransactions}
        updateStore={updateStore}
        data={data}
        type="income"
        isAddingActive={activeAddSection === 'income'}
        onStartAdding={() => setActiveAddSection('income')}
        onCancelAdding={() => setActiveAddSection(null)}
      />

      <CategorySection
        title="Expense"
        categories={expenseCategories}
        onDeleteClick={handleDeleteClick}
        onRename={handleRename}
        hasTransactions={hasTransactions}
        updateStore={updateStore}
        data={data}
        type="expense"
        toggleClassification={toggleClassification}
        isAddingActive={activeAddSection === 'expense'}
        onStartAdding={() => setActiveAddSection('expense')}
        onCancelAdding={() => setActiveAddSection(null)}
      />

      {deleteWarning && (
        <div
          role="presentation"
          onClick={closeDeleteWarning}
          onKeyDown={(e) => e.key === 'Escape' && closeDeleteWarning()}
          style={{ position: 'fixed', inset: 0, background: 'var(--scrim)', display: 'grid', placeItems: 'center', padding: theme.spacing.lg, zIndex: 20000 }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 380, background: 'var(--surface)', borderRadius: theme.borderRadius.xxxl, padding: theme.spacing.xxl, boxShadow: theme.shadows.strong }}
          >
            <h3 id="delete-category-title" style={{ margin: `0 0 ${theme.spacing.xs}`, fontSize: theme.typography.h4, color: 'var(--ink)' }}>
              Delete this category?
            </h3>
            <p style={{ margin: `0 0 ${theme.spacing.lg}`, fontSize: theme.typography.bodySmall, color: 'var(--muted)' }}>
              Would you like to delete all transactions related to this category too?
            </p>

            <div role="radiogroup" aria-label="Related transactions" style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing.sm, marginBottom: theme.spacing.lg }}>
              {[
                { value: true, label: 'Yes, delete all transactions' },
                { value: false, label: 'No, keep transactions' }
              ].map(option => {
                const selected = deleteTransactions === option.value
                return (
                  <button
                    key={String(option.value)}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setDeleteTransactions(option.value)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: theme.spacing.md,
                      minHeight: 48,
                      padding: `0 ${theme.spacing.md}`,
                      textAlign: 'left',
                      background: selected ? 'var(--accent-soft)' : 'var(--surface)',
                      border: `1.5px solid ${selected ? 'var(--accent)' : 'var(--rule)'}`,
                      borderRadius: theme.borderRadius.md,
                      color: 'var(--ink)',
                      fontSize: theme.typography.body
                    }}
                  >
                    <span style={{ display: 'grid', placeItems: 'center', width: 20, height: 20, borderRadius: '50%', border: `2px solid ${selected ? 'var(--accent)' : 'var(--rule-strong)'}`, flexShrink: 0 }}>
                      {selected && <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--accent)' }} />}
                    </span>
                    {option.label}
                  </button>
                )
              })}
            </div>

            {deleteTransactions === true && (
              <div style={{ display: 'flex', gap: theme.spacing.sm, alignItems: 'flex-start', padding: theme.spacing.md, background: 'var(--expense-soft)', borderRadius: theme.borderRadius.md, marginBottom: theme.spacing.lg, color: 'var(--expense)' }}>
                <LuTriangleAlert size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
                <p style={{ margin: 0, fontSize: theme.typography.caption, lineHeight: 1.4 }}>
                  This will change your amounts and balance history.
                </p>
              </div>
            )}

            <div style={{ display: 'flex', gap: theme.spacing.sm }}>
              <Button variant="secondary" block onClick={closeDeleteWarning}>
                Cancel
              </Button>
              <Button variant="danger-solid" block onClick={confirmDeleteAndNotify} disabled={deleteTransactions === null}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function CategorySection({ title, categories, onDeleteClick, onRename, hasTransactions, updateStore, data, type, toggleClassification, isAddingActive, onStartAdding, onCancelAdding }) {
  const [newName, setNewName] = useState('')
  const [newClassification, setNewClassification] = useState('need')
  const [editing, setEditing] = useState(null)
  const [editName, setEditName] = useState('')
  // Deleted categories are shown open, so they are visible straight away
  const [showPrevious, setShowPrevious] = useState(true)
  
  // Filter active categories (not deleted)
  const activeCategories = (data.payments.categories || []).filter(c => c.type === type && !c.isDeleted)
  
  // Filter deleted categories (previous categories)
  const previousCategories = (data.payments.categories || []).filter(c => c.type === type && c.isDeleted)
  
  const handleAdd = async () => {
    if (newName.trim()) {
      const newCategory = { 
        id: uuidv4(), 
        name: newName.trim(), 
        type, 
        classification: type === 'expense' ? newClassification : null, 
        isDefault: false 
      }

      // Save to Supabase
      try {
        await DataRepository.addCategory(newCategory)
      } catch (error) {
        console.error('Error adding category to Supabase:', error)
      }

      updateStore(current => ({
        ...current,
        payments: {
          ...current.payments,
          categories: [
            ...current.payments.categories,
            newCategory
          ]
        }
      }))
      setNewName('')
      setNewClassification('need')
      onCancelAdding()
    }
  }
  
  const handleRestoreCategory = async (category) => {
    // Restore category by marking it as not deleted
    try {
      await DataRepository.updateCategory(category.id, {
        ...category,
        isDeleted: false,
        deletedAt: null
      })
    } catch (error) {
      console.error('Error restoring category in Supabase:', error)
    }

    updateStore(current => ({
      ...current,
      payments: {
        ...current.payments,
        categories: current.payments.categories.map(c =>
          c.id === category.id
            ? { ...c, isDeleted: false, deletedAt: null }
            : c
        ),
        previousCategories: current.payments.previousCategories || []
      }
    }))
    setShowPrevious(false)
    onCancelAdding()
  }
  
  const startEdit = (category) => {
    setEditing(category.id)
    setEditName(category.name)
  }
  
  const saveEdit = () => {
    if (editName.trim()) {
      onRename(editing, editName.trim())
    }
    setEditing(null)
  }

  const isIncome = type === 'income'
  const trimmedNew = newName.trim()

  return (
    <section style={{ marginBottom: theme.spacing.xxl }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.sm }}>
        <h3 style={{ margin: 0, fontSize: theme.typography.h4, display: 'flex', alignItems: 'baseline', gap: theme.spacing.sm }}>
          {title}
          <span style={{ fontFamily: theme.typography.fontFamily, fontSize: theme.typography.caption, fontWeight: 500, color: 'var(--muted)' }}>
            {activeCategories.length} {activeCategories.length === 1 ? 'category' : 'categories'}
          </span>
        </h3>
        {!isAddingActive && (
          <Button variant="ghost" size="small" onClick={onStartAdding} aria-label={`Add ${type} category`}>
            <LuPlus size={16} aria-hidden="true" />
            Add category
          </Button>
        )}
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        {activeCategories.length === 0 && !isAddingActive && (
          <EmptyState
            icon={LuTags}
            title={`No ${type} categories`}
            body="Add a category to start sorting your transactions."
            actionLabel="Add category"
            onAction={onStartAdding}
            style={{ padding: theme.spacing.xl }}
          />
        )}

        {activeCategories.map((category, index) => {
          const isEditing = editing === category.id
          return (
            <div
              key={category.id}
              style={{ borderTop: index === 0 ? 'none' : '1px solid var(--rule)', padding: `${theme.spacing.xs} ${theme.spacing.sm} ${theme.spacing.xs} ${theme.spacing.lg}`, background: isEditing ? 'var(--surface-2)' : 'transparent' }}
            >
              {isEditing ? (
                <div style={{ padding: `${theme.spacing.sm} ${theme.spacing.sm} ${theme.spacing.sm} 0` }}>
                  <label htmlFor={`edit-${category.id}`} className="field-label">Category name</label>
                  <input
                    id={`edit-${category.id}`}
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') saveEdit()
                      if (e.key === 'Escape') setEditing(null)
                    }}
                    autoFocus
                    style={{ width: '100%', minHeight: 44, padding: '0 14px', boxSizing: 'border-box', fontSize: theme.typography.body }}
                  />
                  <div style={{ display: 'flex', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
                    <SaveButton onClick={saveEdit} disabled={!editName.trim()} />
                    <Button variant="secondary" block onClick={() => setEditing(null)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.md, minHeight: 52 }}>
                  <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: '50%', background: theme.chartColors[index % theme.chartColors.length], flexShrink: 0 }} />
                  <span style={{ flex: 1, minWidth: 0, fontSize: theme.typography.body, color: 'var(--ink)', overflowWrap: 'anywhere' }}>
                    {category.name}
                    {category.isDefault && (
                      <span className="chip" style={{ marginLeft: theme.spacing.sm }}>default</span>
                    )}
                  </span>
                  {!isIncome && (
                    <button
                      type="button"
                      onClick={() => toggleClassification(category.id)}
                      aria-label={`${category.name} is a ${category.classification}. Change to ${category.classification === 'need' ? 'want' : 'need'}`}
                      style={{ background: 'transparent', border: 'none', minHeight: 44, padding: 0, display: 'inline-flex', alignItems: 'center' }}
                    >
                      <span className={`chip ${category.classification === 'need' ? 'chip--accent' : ''}`} style={{ textTransform: 'capitalize' }}>
                        {category.classification}
                      </span>
                    </button>
                  )}
                  <button type="button" className="icon-btn" onClick={() => startEdit(category)} aria-label={`Edit ${category.name}`}>
                    <LuPencil size={18} aria-hidden="true" />
                  </button>
                  {!category.isDefault && (
                    <button type="button" className="icon-btn icon-btn--danger" onClick={() => onDeleteClick(category)} aria-label={`Delete ${category.name}`}>
                      <LuTrash2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {isAddingActive && (
          <div style={{ borderTop: activeCategories.length ? '1px solid var(--rule)' : 'none', padding: theme.spacing.lg, background: 'var(--surface-2)' }}>
            <label htmlFor={`new-${type}`} className="field-label">New {type} category</label>
            <input
              id={`new-${type}`}
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAdd()}
              placeholder="Category name"
              autoFocus
              style={{ width: '100%', minHeight: 44, padding: '0 14px', boxSizing: 'border-box', fontSize: theme.typography.body }}
            />
            {type === 'expense' && (
              <div role="radiogroup" aria-label="Need or want" style={{ display: 'flex', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
                {['need', 'want'].map(option => {
                  const selected = newClassification === option
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setNewClassification(option)}
                      style={{
                        flex: 1,
                        minHeight: 44,
                        textTransform: 'capitalize',
                        fontWeight: 500,
                        background: selected ? 'var(--accent-soft)' : 'var(--surface)',
                        color: selected ? 'var(--accent-deep)' : 'var(--ink)',
                        border: `1.5px solid ${selected ? 'var(--accent)' : 'var(--rule-strong)'}`,
                        borderRadius: theme.borderRadius.sm
                      }}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
            )}
            <div style={{ display: 'flex', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
              <SaveButton
                label="Add category"
                savedLabel="Added"
                disabled={!trimmedNew}
                onClick={async () => {
                  await handleAdd()
                  showToast(`${trimmedNew} added`, 'success')
                }}
              />
              <Button
                variant="secondary"
                block
                onClick={() => {
                  onCancelAdding()
                  setNewName('')
                  setNewClassification('need')
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Deleted categories: always visible, restore with one tap */}
      {previousCategories.length > 0 && (
        <div style={{ marginTop: theme.spacing.md }}>
          <button
            type="button"
            onClick={() => setShowPrevious(!showPrevious)}
            aria-expanded={showPrevious}
            style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.xs, minHeight: 44, background: 'transparent', border: 'none', color: 'var(--muted)', fontSize: theme.typography.caption, fontWeight: 500 }}
          >
            <LuChevronDown size={16} aria-hidden="true" style={{ transform: showPrevious ? 'rotate(0deg)' : 'rotate(-90deg)', transition: theme.transitions.normal }} />
            Deleted categories ({previousCategories.length})
          </button>

          {showPrevious && (
            <div className="card" style={{ overflow: 'hidden', boxShadow: 'none', background: 'var(--surface-2)' }}>
              {previousCategories.map((cat, index) => (
                <div key={cat.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md, padding: `${theme.spacing.xs} ${theme.spacing.sm} ${theme.spacing.xs} ${theme.spacing.lg}`, borderTop: index === 0 ? 'none' : '1px solid var(--rule)' }}>
                  <span style={{ color: 'var(--muted)', textDecoration: 'line-through', overflowWrap: 'anywhere' }}>{cat.name}</span>
                  <Button
                    variant="ghost"
                    size="small"
                    onClick={async () => {
                      await handleRestoreCategory(cat)
                      showToast(`${cat.name} restored`, 'success')
                    }}
                  >
                    <LuUndo2 size={16} aria-hidden="true" />
                    Restore
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
