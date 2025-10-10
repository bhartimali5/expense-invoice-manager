import React, { createContext, useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'

export const ExpenseSubmissionContext = createContext()

const STORAGE_KEY = 'expenses'
const DRAFTS_KEY = 'expense_drafts'

export function ExpenseSubmissionProvider({ children }) {
  const { user } = useAuth()
  const [expenses, setExpenses] = useState([])
  const [drafts, setDrafts] = useState([])

  // Load expenses and drafts from localStorage on mount
  useEffect(() => {
    const storedExpenses = localStorage.getItem(STORAGE_KEY)
    const storedDrafts = localStorage.getItem(DRAFTS_KEY)

    if (storedExpenses) {
      setExpenses(JSON.parse(storedExpenses))
    }

    if (storedDrafts) {
      setDrafts(JSON.parse(storedDrafts))
    }
  }, [])

  // Save expenses to localStorage whenever they change
  useEffect(() => {
    if (expenses.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [expenses])

  // Save drafts to localStorage whenever they change
  useEffect(() => {
    if (drafts.length > 0) {
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts))
    } else {
      localStorage.removeItem(DRAFTS_KEY)
    }
  }, [drafts])

  const generateExpenseId = () => {
    const timestamp = Date.now()
    const random = Math.floor(Math.random() * 1000)
    return `exp-${timestamp}-${random}`
  }

  const submitExpense = (expenseData) => {
    if (!user) {
      throw new Error('User must be logged in to submit expenses')
    }

    const newExpense = {
      id: generateExpenseId(),
      ...expenseData,
      submittedBy: user.name,
      submittedById: user.id,
      submitterEmail: user.email,
      department: user.department,
      status: 'pending',
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    setExpenses(prev => [...prev, newExpense])

    // Remove from drafts if it was a draft
    if (expenseData.draftId) {
      setDrafts(prev => prev.filter(d => d.id !== expenseData.draftId))
    }

    return newExpense
  }

  const saveDraft = (draftData) => {
    if (!user) {
      throw new Error('User must be logged in to save drafts')
    }

    const draftId = draftData.id || `draft-${Date.now()}`

    const draft = {
      ...draftData,
      id: draftId,
      userId: user.id,
      savedAt: new Date().toISOString()
    }

    setDrafts(prev => {
      const existingIndex = prev.findIndex(d => d.id === draftId)
      if (existingIndex >= 0) {
        // Update existing draft
        const updated = [...prev]
        updated[existingIndex] = draft
        return updated
      } else {
        // Add new draft
        return [...prev, draft]
      }
    })

    return draft
  }

  const deleteDraft = (draftId) => {
    setDrafts(prev => prev.filter(d => d.id !== draftId))
  }

  const getExpensesByUser = (userId) => {
    return expenses.filter(exp => exp.submittedById === userId)
  }

  const getDraftsByUser = (userId) => {
    return drafts.filter(draft => draft.userId === userId)
  }

  const getExpenseById = (expenseId) => {
    return expenses.find(exp => exp.id === expenseId)
  }

  const updateExpenseStatus = (expenseId, newStatus, approverInfo = {}) => {
    setExpenses(prev =>
      prev.map(exp =>
        exp.id === expenseId
          ? {
              ...exp,
              status: newStatus,
              ...approverInfo,
              updatedAt: new Date().toISOString()
            }
          : exp
      )
    )
  }

  const getAllExpenses = () => {
    return expenses
  }

  const getExpensesByDepartment = (department) => {
    return expenses.filter(exp => exp.department === department)
  }

  const getExpensesByStatus = (status) => {
    return expenses.filter(exp => exp.status === status)
  }

  const value = {
    expenses,
    drafts,
    submitExpense,
    saveDraft,
    deleteDraft,
    getExpensesByUser,
    getDraftsByUser,
    getExpenseById,
    updateExpenseStatus,
    getAllExpenses,
    getExpensesByDepartment,
    getExpensesByStatus
  }

  return (
    <ExpenseSubmissionContext.Provider value={value}>
      {children}
    </ExpenseSubmissionContext.Provider>
  )
}
