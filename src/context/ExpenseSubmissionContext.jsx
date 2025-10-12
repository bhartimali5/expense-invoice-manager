import React, { createContext, useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import {
  getInitialApprovalStatus,
  getNextStatusAfterApproval,
  getApprovers,
  createApprovalAction,
  APPROVAL_STATUS
} from '../utils/approvalWorkflow'

export const ExpenseSubmissionContext = createContext()

const STORAGE_KEY = 'expenses'
const DRAFTS_KEY = 'expense_drafts'
const APPROVAL_CONFIG_KEY = 'approval_config'

export function ExpenseSubmissionProvider({ children }) {
  const { user } = useAuth()
  const [expenses, setExpenses] = useState([])
  const [drafts, setDrafts] = useState([])
  const [approvalConfig, setApprovalConfig] = useState(null)

  // Load expenses, drafts, and approval config from localStorage on mount
  useEffect(() => {
    const storedExpenses = localStorage.getItem(STORAGE_KEY)
    const storedDrafts = localStorage.getItem(DRAFTS_KEY)
    const storedConfig = localStorage.getItem(APPROVAL_CONFIG_KEY)

    if (storedExpenses) {
      setExpenses(JSON.parse(storedExpenses))
    }

    if (storedDrafts) {
      setDrafts(JSON.parse(storedDrafts))
    }

    if (storedConfig) {
      setApprovalConfig(JSON.parse(storedConfig))
    } else {
      // Load default config from utility
      const { DEFAULT_APPROVAL_CONFIG } = require('../utils/approvalWorkflow')
      setApprovalConfig(DEFAULT_APPROVAL_CONFIG)
      localStorage.setItem(APPROVAL_CONFIG_KEY, JSON.stringify(DEFAULT_APPROVAL_CONFIG))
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

  const submitExpense = (expenseData, notificationCallback = null) => {
    if (!user) {
      throw new Error('User must be logged in to submit expenses')
    }

    if (!approvalConfig) {
      throw new Error('Approval configuration not loaded')
    }

    // Determine initial approval status
    const initialStatus = getInitialApprovalStatus(expenseData, approvalConfig)

    const newExpense = {
      id: generateExpenseId(),
      ...expenseData,
      submittedBy: user.name,
      submittedById: user.id,
      submitterEmail: user.email,
      department: user.department,
      status: initialStatus,
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      approvalHistory: [{
        id: `action-${Date.now()}`,
        actionBy: user.name,
        actionById: user.id,
        action: 'submitted',
        comment: '',
        timestamp: new Date().toISOString()
      }]
    }

    setExpenses(prev => [...prev, newExpense])

    // Remove from drafts if it was a draft
    if (expenseData.draftId) {
      setDrafts(prev => prev.filter(d => d.id !== expenseData.draftId))
    }

    // Trigger notifications if callback provided
    if (notificationCallback && initialStatus !== APPROVAL_STATUS.APPROVED) {
      // Get approvers who need to be notified
      const users = JSON.parse(localStorage.getItem('users') || '[]')
      const approvers = getApprovers(newExpense, users, approvalConfig)

      if (approvers.length > 0 && approvers[0].users) {
        notificationCallback(newExpense, user, approvers[0].users)
      }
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

  /**
   * Approve an expense and move it to next approval level or mark as approved
   */
  const approveExpense = (expenseId, approver, comment = '', notificationCallback = null) => {
    const expense = expenses.find(exp => exp.id === expenseId)
    if (!expense) {
      throw new Error('Expense not found')
    }

    if (!approvalConfig) {
      throw new Error('Approval configuration not loaded')
    }

    // Determine next status
    const nextStatus = getNextStatusAfterApproval(expense.status, expense, approvalConfig)

    // Create approval action
    const approvalAction = createApprovalAction(approver, 'approved', comment)

    // Update expense
    const updatedExpense = {
      ...expense,
      status: nextStatus,
      approvalHistory: [...(expense.approvalHistory || []), approvalAction],
      updatedAt: new Date().toISOString(),
      ...(nextStatus === APPROVAL_STATUS.APPROVED && {
        approvedBy: approver.name,
        approvedById: approver.id,
        approvedAt: new Date().toISOString()
      })
    }

    setExpenses(prev =>
      prev.map(exp => exp.id === expenseId ? updatedExpense : exp)
    )

    // Trigger notifications
    if (notificationCallback) {
      if (nextStatus === APPROVAL_STATUS.APPROVED) {
        // Notify submitter of approval
        const submitter = { id: expense.submittedById, email: expense.submitterEmail, name: expense.submittedBy }
        notificationCallback('approved', updatedExpense, submitter, approver)
      } else if (nextStatus === APPROVAL_STATUS.PENDING_FINANCE) {
        // Notify finance team
        const users = JSON.parse(localStorage.getItem('users') || '[]')
        const financeUsers = users.filter(u => u.role === 'Finance' || u.role === 'Admin')
        const submitter = { id: expense.submittedById, email: expense.submitterEmail, name: expense.submittedBy }
        notificationCallback('nextLevel', updatedExpense, submitter, financeUsers, 'Finance')
      }
    }

    return updatedExpense
  }

  /**
   * Reject an expense
   */
  const rejectExpense = (expenseId, approver, reason = '', notificationCallback = null) => {
    const expense = expenses.find(exp => exp.id === expenseId)
    if (!expense) {
      throw new Error('Expense not found')
    }

    // Create rejection action
    const rejectionAction = createApprovalAction(approver, 'rejected', reason)

    // Update expense
    const updatedExpense = {
      ...expense,
      status: APPROVAL_STATUS.REJECTED,
      approvalHistory: [...(expense.approvalHistory || []), rejectionAction],
      rejectedBy: approver.name,
      rejectedById: approver.id,
      rejectedAt: new Date().toISOString(),
      rejectionReason: reason,
      updatedAt: new Date().toISOString()
    }

    setExpenses(prev =>
      prev.map(exp => exp.id === expenseId ? updatedExpense : exp)
    )

    // Trigger notification to submitter
    if (notificationCallback) {
      const submitter = { id: expense.submittedById, email: expense.submitterEmail, name: expense.submittedBy }
      notificationCallback('rejected', updatedExpense, submitter, approver, reason)
    }

    return updatedExpense
  }

  /**
   * Add a comment to an expense
   */
  const commentOnExpense = (expenseId, commenter, comment, notificationCallback = null) => {
    const expense = expenses.find(exp => exp.id === expenseId)
    if (!expense) {
      throw new Error('Expense not found')
    }

    // Create comment action
    const commentAction = createApprovalAction(commenter, 'commented', comment)

    // Update expense
    const updatedExpense = {
      ...expense,
      approvalHistory: [...(expense.approvalHistory || []), commentAction],
      updatedAt: new Date().toISOString()
    }

    setExpenses(prev =>
      prev.map(exp => exp.id === expenseId ? updatedExpense : exp)
    )

    // Trigger notification to submitter
    if (notificationCallback) {
      const submitter = { id: expense.submittedById, email: expense.submitterEmail, name: expense.submittedBy }
      notificationCallback('commented', updatedExpense, submitter, commenter, comment)
    }

    return updatedExpense
  }

  /**
   * Update approval configuration (Admin only)
   */
  const updateApprovalConfig = (newConfig) => {
    setApprovalConfig(newConfig)
    localStorage.setItem(APPROVAL_CONFIG_KEY, JSON.stringify(newConfig))
    return newConfig
  }

  /**
   * Get approval configuration
   */
  const getApprovalConfig = () => {
    return approvalConfig
  }

  const value = {
    expenses,
    drafts,
    approvalConfig,
    submitExpense,
    saveDraft,
    deleteDraft,
    getExpensesByUser,
    getDraftsByUser,
    getExpenseById,
    updateExpenseStatus,
    getAllExpenses,
    getExpensesByDepartment,
    getExpensesByStatus,
    approveExpense,
    rejectExpense,
    commentOnExpense,
    updateApprovalConfig,
    getApprovalConfig
  }

  return (
    <ExpenseSubmissionContext.Provider value={value}>
      {children}
    </ExpenseSubmissionContext.Provider>
  )
}
