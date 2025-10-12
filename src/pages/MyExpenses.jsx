import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useExpenseSubmission } from '../hooks/useExpenseSubmission'
import { useCurrency } from '../hooks/useCurrency'
import { formatCurrency } from '../utils/currencyFormatter'
import { getStatusDisplay } from '../utils/approvalWorkflow'

function MyExpenses() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { getAllExpenses } = useExpenseSubmission()
  const { baseCurrency } = useCurrency()

  const [selectedExpense, setSelectedExpense] = useState(null)
  const [showDetailsDialog, setShowDetailsDialog] = useState(false)
  const [showHistoryDialog, setShowHistoryDialog] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')

  // Get expenses submitted by current user
  const myExpenses = useMemo(() => {
    const allExpenses = getAllExpenses()
    return allExpenses.filter(exp => exp.submittedById === user?.id)
  }, [getAllExpenses, user])

  // Filter by status
  const filteredExpenses = useMemo(() => {
    if (statusFilter === 'all') return myExpenses
    return myExpenses.filter(exp => exp.status === statusFilter)
  }, [myExpenses, statusFilter])

  // Calculate statistics
  const stats = useMemo(() => {
    const total = myExpenses.reduce((sum, exp) => sum + (exp.baseAmount || exp.totalAmount || 0), 0)
    const approved = myExpenses.filter(exp => exp.status === 'approved')
    const pending = myExpenses.filter(exp =>
      exp.status === 'pending_manager' || exp.status === 'pending_finance'
    )
    const rejected = myExpenses.filter(exp => exp.status === 'rejected')

    return {
      total: myExpenses.length,
      totalAmount: total,
      approved: approved.length,
      approvedAmount: approved.reduce((sum, exp) => sum + (exp.baseAmount || exp.totalAmount || 0), 0),
      pending: pending.length,
      pendingAmount: pending.reduce((sum, exp) => sum + (exp.baseAmount || exp.totalAmount || 0), 0),
      rejected: rejected.length
    }
  }, [myExpenses])

  const handleViewDetails = (expense) => {
    setSelectedExpense(expense)
    setShowDetailsDialog(true)
  }

  const handleViewHistory = (expense) => {
    setSelectedExpense(expense)
    setShowHistoryDialog(true)
  }

  const handleCloseDialogs = () => {
    setShowDetailsDialog(false)
    setShowHistoryDialog(false)
    setSelectedExpense(null)
  }

  const getActionIcon = (action) => {
    const icons = {
      submitted: '📤',
      approved: '✅',
      rejected: '❌',
      commented: '💬'
    }
    return icons[action] || '📝'
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="my-expenses">
      <div className="page-header">
        <div>
          <h1>My Expenses</h1>
          <p className="page-subtitle">
            Track your submitted expenses and their approval status
          </p>
        </div>
        <button onClick={() => navigate('/submit-expense')} className="btn-primary">
          Submit New Expense
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="stats-cards">
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Submitted</div>
            <div className="stat-amount">{formatCurrency(stats.totalAmount, baseCurrency)}</div>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <div className="stat-value">{stats.approved}</div>
            <div className="stat-label">Approved</div>
            <div className="stat-amount">{formatCurrency(stats.approvedAmount, baseCurrency)}</div>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-icon">⏳</div>
          <div className="stat-content">
            <div className="stat-value">{stats.pending}</div>
            <div className="stat-label">Pending</div>
            <div className="stat-amount">{formatCurrency(stats.pendingAmount, baseCurrency)}</div>
          </div>
        </div>

        <div className="stat-card error">
          <div className="stat-icon">❌</div>
          <div className="stat-content">
            <div className="stat-value">{stats.rejected}</div>
            <div className="stat-label">Rejected</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <label htmlFor="status-filter">Filter by Status:</label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Expenses ({myExpenses.length})</option>
            <option value="pending_manager">Pending Manager Approval</option>
            <option value="pending_finance">Pending Finance Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="draft">Drafts</option>
          </select>
        </div>
      </div>

      {/* Expenses Table */}
      {filteredExpenses.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📄</div>
          <h3>No Expenses Found</h3>
          <p>
            {statusFilter === 'all'
              ? "You haven't submitted any expenses yet."
              : `You have no expenses with status: ${statusFilter.replace('_', ' ')}`
            }
          </p>
          <button onClick={() => navigate('/submit-expense')} className="btn-primary">
            Submit Your First Expense
          </button>
        </div>
      ) : (
        <div className="table-container">
          <table className="expenses-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.map((expense) => {
                const statusDisplay = getStatusDisplay(expense.status)
                return (
                  <tr key={expense.id}>
                    <td>{formatDate(expense.date)}</td>
                    <td>
                      <span className={`document-type-badge ${expense.documentType}`}>
                        {expense.documentType === 'expense' ? '💳' : '📄'} {expense.documentType}
                      </span>
                    </td>
                    <td>{expense.vendor}</td>
                    <td className="amount-cell">
                      <div className="amount-primary">
                        {formatCurrency(expense.baseAmount || expense.totalAmount, baseCurrency)}
                      </div>
                      {expense.originalCurrency && expense.originalCurrency !== baseCurrency && (
                        <div className="amount-secondary">
                          {formatCurrency(expense.originalAmount, expense.originalCurrency)}
                        </div>
                      )}
                    </td>
                    <td className="description-cell">
                      <div className="description-text">{expense.description}</div>
                    </td>
                    <td>
                      <span className={`status-badge ${expense.status}`}>
                        {statusDisplay.icon} {statusDisplay.label}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          onClick={() => handleViewDetails(expense)}
                          className="btn-sm btn-outline"
                          title="View Details"
                        >
                          👁️ Details
                        </button>
                        <button
                          onClick={() => handleViewHistory(expense)}
                          className="btn-sm btn-outline"
                          title="View Approval History"
                        >
                          📋 History
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Details Dialog */}
      {showDetailsDialog && selectedExpense && (
        <div className="modal-overlay" onClick={handleCloseDialogs}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Expense Details</h2>
              <button className="modal-close-btn" onClick={handleCloseDialogs}>×</button>
            </div>
            <div className="modal-body">
              <div className="expense-details-grid">
                <div className="detail-row">
                  <label>Document Type:</label>
                  <span className={`document-type-badge ${selectedExpense.documentType}`}>
                    {selectedExpense.documentType === 'expense' ? '💳' : '📄'} {selectedExpense.documentType}
                  </span>
                </div>
                <div className="detail-row">
                  <label>Status:</label>
                  <span className={`status-badge ${selectedExpense.status}`}>
                    {getStatusDisplay(selectedExpense.status).icon} {getStatusDisplay(selectedExpense.status).label}
                  </span>
                </div>
                <div className="detail-row">
                  <label>Date:</label>
                  <span>{formatDate(selectedExpense.date)}</span>
                </div>
                <div className="detail-row">
                  <label>Vendor/Supplier:</label>
                  <span>{selectedExpense.vendor}</span>
                </div>
                <div className="detail-row">
                  <label>Amount:</label>
                  <div>
                    <div className="amount-primary">
                      {formatCurrency(selectedExpense.baseAmount || selectedExpense.totalAmount, baseCurrency)} {baseCurrency}
                    </div>
                    {selectedExpense.originalCurrency && selectedExpense.originalCurrency !== baseCurrency && (
                      <div className="amount-secondary">
                        Original: {formatCurrency(selectedExpense.originalAmount, selectedExpense.originalCurrency)} {selectedExpense.originalCurrency}
                        <br />
                        Exchange Rate: 1 {selectedExpense.originalCurrency} = {selectedExpense.exchangeRate.toFixed(4)} {baseCurrency}
                      </div>
                    )}
                  </div>
                </div>
                <div className="detail-row full-width">
                  <label>Description:</label>
                  <p>{selectedExpense.description}</p>
                </div>
                <div className="detail-row">
                  <label>Submitted:</label>
                  <span>{formatDateTime(selectedExpense.submittedAt)}</span>
                </div>
                {selectedExpense.approvedAt && (
                  <div className="detail-row">
                    <label>Approved:</label>
                    <span>{formatDateTime(selectedExpense.approvedAt)} by {selectedExpense.approvedBy}</span>
                  </div>
                )}
                {selectedExpense.costSegments && selectedExpense.costSegments.length > 1 && (
                  <div className="detail-row full-width">
                    <label>Cost Categories:</label>
                    <div className="cost-segments-list">
                      {selectedExpense.costSegments.map((segment) => (
                        <div key={segment.id} className="segment-item">
                          <span className="segment-category">{segment.categoryName}</span>
                          <span className="segment-amount">
                            {formatCurrency(segment.baseAmount || segment.amount, baseCurrency)} ({segment.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {selectedExpense.attachments && selectedExpense.attachments.length > 0 && (
                  <div className="detail-row full-width">
                    <label>Attachments:</label>
                    <div className="attachments-list">
                      {selectedExpense.attachments.map((file) => (
                        <div key={file.id} className="attachment-item">
                          📎 {file.name} ({(file.size / 1024).toFixed(2)} KB)
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={handleCloseDialogs} className="btn-primary">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* History Dialog */}
      {showHistoryDialog && selectedExpense && (
        <div className="modal-overlay" onClick={handleCloseDialogs}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Approval History</h2>
              <button className="modal-close-btn" onClick={handleCloseDialogs}>×</button>
            </div>
            <div className="modal-body">
              <div className="expense-summary">
                <h3>{selectedExpense.vendor} - {formatCurrency(selectedExpense.baseAmount || selectedExpense.totalAmount, baseCurrency)}</h3>
                <p>{selectedExpense.description}</p>
                <span className={`status-badge ${selectedExpense.status}`}>
                  {getStatusDisplay(selectedExpense.status).icon} {getStatusDisplay(selectedExpense.status).label}
                </span>
              </div>

              {selectedExpense.approvalHistory && selectedExpense.approvalHistory.length > 0 ? (
                <div className="approval-timeline">
                  {selectedExpense.approvalHistory.map((action, index) => (
                    <div key={action.id || index} className="timeline-item">
                      <div className="timeline-marker">
                        <div className={`timeline-icon ${action.action}`}>
                          {getActionIcon(action.action)}
                        </div>
                      </div>
                      <div className="timeline-content">
                        <div className="timeline-header">
                          <span className={`timeline-action ${action.action}`}>
                            {action.action.charAt(0).toUpperCase() + action.action.slice(1)}
                          </span>
                          <span className="timeline-time">{formatDateTime(action.timestamp)}</span>
                        </div>
                        <div className="timeline-actor">
                          <strong>{action.actionBy}</strong>
                          {action.actionByRole && <span className="role-tag">({action.actionByRole})</span>}
                        </div>
                        {action.comment && (
                          <div className="timeline-comment">
                            <div className="comment-icon">💬</div>
                            <div className="comment-text">{action.comment}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>No approval history available</p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button onClick={handleCloseDialogs} className="btn-primary">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyExpenses
