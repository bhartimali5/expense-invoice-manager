import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { usePermissions } from '../hooks/usePermissions'
import { useExpenseSubmission } from '../hooks/useExpenseSubmission'
import { useSegments } from '../hooks/useSegments'
import { formatCurrency as formatCurrencyUtil } from '../utils/currencyFormatter'
import Tooltip from '../components/Tooltip'

function ApproveExpenses() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const permissions = usePermissions()
  const { getAllExpenses, updateExpenseStatus } = useExpenseSubmission()
  const { getSegmentById } = useSegments()
  const [expenses, setExpenses] = useState([])
  const [message, setMessage] = useState(null)

  // Load real expenses from context on mount
  useEffect(() => {
    setExpenses(getAllExpenses())
  }, [])

  // Filter expenses based on role
  const getFilteredExpenses = () => {
    if (permissions.isAdmin) {
      // Admin can see all expenses
      return expenses.filter(e => e.status === 'pending')
    } else if (permissions.isFinance) {
      // Finance can see all expenses across all departments
      return expenses.filter(e => e.status === 'pending')
    } else if (permissions.isManager) {
      // Manager can only see expenses from their department
      return expenses.filter(
        e => e.status === 'pending' && e.department === user.department
      )
    }
    return []
  }

  const handleApprove = (expenseId) => {
    // Update status in context
    updateExpenseStatus(expenseId, 'approved', {
      approvedBy: user.name,
      approvedById: user.id,
      approvedAt: new Date().toISOString()
    })

    // Update local state
    setExpenses(getAllExpenses())

    setMessage({ type: 'success', text: 'Expense approved successfully!' })
    setTimeout(() => setMessage(null), 3000)
  }

  const handleReject = (expenseId) => {
    // Update status in context
    updateExpenseStatus(expenseId, 'rejected', {
      rejectedBy: user.name,
      rejectedById: user.id,
      rejectedAt: new Date().toISOString()
    })

    // Update local state
    setExpenses(getAllExpenses())

    setMessage({ type: 'success', text: 'Expense rejected successfully!' })
    setTimeout(() => setMessage(null), 3000)
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  // Get categories from cost segments with segment metadata
  const getSegmentCategories = (expense) => {
    if (!expense.costSegments || expense.costSegments.length === 0) {
      return []
    }

    // Get unique categories with their segment metadata
    const uniqueCategories = []
    const seenIds = new Set()

    expense.costSegments.forEach(seg => {
      if (!seenIds.has(seg.categoryId)) {
        seenIds.add(seg.categoryId)
        const segmentData = getSegmentById(seg.categoryId)
        uniqueCategories.push({
          id: seg.categoryId,
          name: seg.categoryName,
          icon: segmentData?.icon || '📋',
          color: segmentData?.color || '#9E9E9E'
        })
      }
    })

    return uniqueCategories
  }

  const filteredExpenses = getFilteredExpenses()
  const totalPendingAmount = filteredExpenses.reduce((sum, exp) => sum + exp.totalAmount, 0)

  return (
    <div className="approve-expenses">
      <div className="page-header">
        <div>
          <h1>Approve Expenses</h1>
          <p className="page-subtitle">
            {permissions.isAdmin && 'Admin: Review and approve all expenses'}
            {permissions.isFinance && 'Finance: Review and approve expenses across all departments'}
            {permissions.isManager && `Manager: Review and approve expenses for ${user?.department} department`}
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="btn-secondary"
        >
          Back to Dashboard
        </button>
      </div>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="permission-info">
        <div className="info-card">
          <h3>Permission Information</h3>
          <p>
            <strong>Your Role:</strong> <span className={`role-badge role-${user?.role?.toLowerCase()}`}>{user?.role}</span>
          </p>
          <p>
            <strong>Access Level:</strong> {permissions.isAdmin ? 'All Departments' : permissions.isFinance ? 'All Departments' : `${user?.department} Department Only`}
          </p>
          <p className="permission-note">
            {permissions.isManager && '⚠️ As a Manager, you can only approve expenses from your department.'}
            {permissions.isFinance && '✓ As Finance, you can approve expenses from all departments.'}
            {permissions.isAdmin && '✓ As Admin, you have full access to all expenses.'}
          </p>
        </div>
      </div>

      {filteredExpenses.length === 0 ? (
        <div className="empty-state-container">
          <div className="empty-state">
            <h3>No Pending Expenses</h3>
            <p>There are no expenses waiting for your approval at this time.</p>
          </div>
        </div>
      ) : (
        <>
          <div className="expenses-summary">
            <div className="summary-card">
              <span className="summary-value">{filteredExpenses.length}</span>
              <span className="summary-label">Pending Expenses</span>
            </div>
            <div className="summary-card">
              <span className="summary-value">{formatCurrency(totalPendingAmount)}</span>
              <span className="summary-label">Total Amount</span>
            </div>
          </div>

          <div className="expenses-table-container">
            <h3>Pending Approvals</h3>
            <table className="expenses-table">
              <thead>
                <tr>
                  <th>Submitted By</th>
                  <th>Department</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id}>
                    <td>
                      <div className="employee-info">
                        <span className="employee-avatar">
                          {expense.submittedBy.charAt(0).toUpperCase()}
                        </span>
                        <span className="employee-name">{expense.submittedBy}</span>
                      </div>
                    </td>
                    <td>
                      <span className="department-badge">{expense.department}</span>
                    </td>
                    <td>
                      <div className="segment-badges">
                        {getSegmentCategories(expense).length > 0 ? (
                          getSegmentCategories(expense).slice(0, 2).map((segment, index) => (
                            <span
                              key={segment.id}
                              className="segment-badge"
                              style={{ borderLeftColor: segment.color }}
                              title={segment.name}
                            >
                              <span className="segment-icon">{segment.icon}</span>
                              <span className="segment-name">{segment.name}</span>
                            </span>
                          ))
                        ) : (
                          <span className="category-badge">N/A</span>
                        )}
                        {getSegmentCategories(expense).length > 2 && (
                          <span className="more-segments">
                            +{getSegmentCategories(expense).length - 2}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="expense-description">{expense.description}</td>
                    <td>{formatDate(expense.date)}</td>
                    <td>
                      <div className="expense-amount">
                        {expense.originalCurrency && expense.originalCurrency !== 'USD' ? (
                          <>
                            <span className="original-amount">
                              {formatCurrencyUtil(expense.originalAmount, expense.originalCurrency)}
                            </span>
                            <span className="converted-amount">
                              ≈ {formatCurrency(expense.baseAmount || expense.totalAmount)}
                              <Tooltip
                                text={`Exchange rate: 1 ${expense.originalCurrency} = ${expense.exchangeRate?.toFixed(4)} USD (converted on ${formatDate(expense.conversionDate || expense.date)})`}
                                position="left"
                              >
                                <span className="exchange-rate-icon"> 🔄</span>
                              </Tooltip>
                            </span>
                          </>
                        ) : (
                          <span className="base-amount">
                            {formatCurrency(expense.totalAmount)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          onClick={() => handleApprove(expense.id)}
                          className="btn-approve"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReject(expense.id)}
                          className="btn-reject"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

export default ApproveExpenses
