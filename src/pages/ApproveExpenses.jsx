import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { usePermissions } from '../hooks/usePermissions'
import { useExpenseSubmission } from '../hooks/useExpenseSubmission'
import { useSegments } from '../hooks/useSegments'
import { useNotifications } from '../hooks/useNotifications'
import { formatCurrency as formatCurrencyUtil } from '../utils/currencyFormatter'
import { canUserApprove, getStatusDisplay, APPROVAL_STATUS } from '../utils/approvalWorkflow'
import Tooltip from '../components/Tooltip'

function ApproveExpenses() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const permissions = usePermissions()
  const {
    getAllExpenses,
    approveExpense,
    rejectExpense,
    commentOnExpense,
    getApprovalConfig
  } = useExpenseSubmission()
  const { getSegmentById } = useSegments()
  const {
    notifyExpenseApproved,
    notifyExpenseRejected,
    notifyExpenseCommented,
    notifyNextApprovalLevel
  } = useNotifications()

  const [expenses, setExpenses] = useState([])
  const [message, setMessage] = useState(null)
  const [selectedExpense, setSelectedExpense] = useState(null)
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [showCommentDialog, setShowCommentDialog] = useState(false)
  const [showHistoryDialog, setShowHistoryDialog] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [comment, setComment] = useState('')
  const [actionType, setActionType] = useState(null) // 'approve', 'reject', 'comment'

  const approvalConfig = getApprovalConfig()

  // Load real expenses from context on mount
  useEffect(() => {
    loadExpenses()
  }, [])

  const loadExpenses = () => {
    setExpenses(getAllExpenses())
  }

  // Filter expenses based on role and approval status
  const getFilteredExpenses = () => {
    return expenses.filter(expense => {
      // Only show expenses that need approval
      if (expense.status === APPROVAL_STATUS.APPROVED || expense.status === APPROVAL_STATUS.REJECTED) {
        return false
      }

      // Check if user can approve this expense
      return canUserApprove(user, expense, approvalConfig)
    })
  }

  const handleApproveClick = (expense) => {
    setSelectedExpense(expense)
    setActionType('approve')
    setComment('')
    setShowCommentDialog(true)
  }

  const handleRejectClick = (expense) => {
    setSelectedExpense(expense)
    setRejectReason('')
    setShowRejectDialog(true)
  }

  const handleCommentClick = (expense) => {
    setSelectedExpense(expense)
    setActionType('comment')
    setComment('')
    setShowCommentDialog(true)
  }

  const handleViewHistory = (expense) => {
    setSelectedExpense(expense)
    setShowHistoryDialog(true)
  }

  const handleConfirmApprove = () => {
    if (!selectedExpense) return

    try {
      const updatedExpense = approveExpense(
        selectedExpense.id,
        user,
        comment,
        (type, expense, submitter, approverOrUsers, level) => {
          if (type === 'approved') {
            notifyExpenseApproved(expense, submitter, approverOrUsers)
          } else if (type === 'nextLevel') {
            notifyNextApprovalLevel(expense, submitter, approverOrUsers, level)
          }
        }
      )

      const statusDisplay = getStatusDisplay(updatedExpense.status)

      loadExpenses()
      setShowCommentDialog(false)
      setSelectedExpense(null)
      setComment('')

      setMessage({
        type: 'success',
        text: `Expense approved! ${statusDisplay.label}`
      })
      setTimeout(() => setMessage(null), 5000)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleConfirmReject = () => {
    if (!selectedExpense || !rejectReason.trim()) {
      setMessage({ type: 'error', text: 'Please provide a reason for rejection' })
      setTimeout(() => setMessage(null), 3000)
      return
    }

    try {
      rejectExpense(
        selectedExpense.id,
        user,
        rejectReason,
        (type, expense, submitter, approver, reason) => {
          notifyExpenseRejected(expense, submitter, approver, reason)
        }
      )

      loadExpenses()
      setShowRejectDialog(false)
      setSelectedExpense(null)
      setRejectReason('')

      setMessage({ type: 'success', text: 'Expense rejected' })
      setTimeout(() => setMessage(null), 3000)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleConfirmComment = () => {
    if (!selectedExpense || !comment.trim()) {
      setMessage({ type: 'error', text: 'Please enter a comment' })
      setTimeout(() => setMessage(null), 3000)
      return
    }

    try {
      commentOnExpense(
        selectedExpense.id,
        user,
        comment,
        (type, expense, submitter, commenter, commentText) => {
          notifyExpenseCommented(expense, submitter, commenter, commentText)
        }
      )

      loadExpenses()
      setShowCommentDialog(false)
      setSelectedExpense(null)
      setComment('')

      setMessage({ type: 'success', text: 'Comment added successfully' })
      setTimeout(() => setMessage(null), 3000)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setTimeout(() => setMessage(null), 3000)
    }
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

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getSegmentCategories = (expense) => {
    if (!expense.costSegments || expense.costSegments.length === 0) {
      return []
    }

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
  const totalPendingAmount = filteredExpenses.reduce((sum, exp) => sum + (exp.totalAmount || 0), 0)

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
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((expense) => {
                  const statusDisplay = getStatusDisplay(expense.status)
                  return (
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
                            getSegmentCategories(expense).slice(0, 2).map((segment) => (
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
                        <span className={`status-badge ${expense.status}`} title={statusDisplay.description}>
                          {statusDisplay.icon} {statusDisplay.label}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons-vertical">
                          <button
                            onClick={() => handleApproveClick(expense)}
                            className="btn-approve"
                            title="Approve expense"
                          >
                            ✓ Approve
                          </button>
                          <button
                            onClick={() => handleRejectClick(expense)}
                            className="btn-reject"
                            title="Reject expense"
                          >
                            ✗ Reject
                          </button>
                          <button
                            onClick={() => handleCommentClick(expense)}
                            className="btn-comment"
                            title="Add comment"
                          >
                            💬 Comment
                          </button>
                          <button
                            onClick={() => handleViewHistory(expense)}
                            className="btn-secondary btn-small"
                            title="View history"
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
        </>
      )}

      {/* Approve/Comment Dialog */}
      {showCommentDialog && selectedExpense && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3>{actionType === 'approve' ? 'Approve Expense' : 'Add Comment'}</h3>
              <button className="modal-close" onClick={() => setShowCommentDialog(false)}>×</button>
            </div>
            <div className="modal-body">
              <p>
                <strong>Expense:</strong> {selectedExpense.description}<br />
                <strong>Amount:</strong> {formatCurrency(selectedExpense.totalAmount)}<br />
                <strong>Submitted by:</strong> {selectedExpense.submittedBy}
              </p>
              <div className="form-field">
                <label htmlFor="comment">
                  {actionType === 'approve' ? 'Add an optional comment:' : 'Comment: *'}
                </label>
                <textarea
                  id="comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={actionType === 'approve' ? 'Optional comment...' : 'Add your comment or question...'}
                  rows="4"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowCommentDialog(false)}>
                Cancel
              </button>
              <button
                className={actionType === 'approve' ? 'btn-approve' : 'btn-primary'}
                onClick={actionType === 'approve' ? handleConfirmApprove : handleConfirmComment}
              >
                {actionType === 'approve' ? 'Approve' : 'Add Comment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Dialog */}
      {showRejectDialog && selectedExpense && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3>Reject Expense</h3>
              <button className="modal-close" onClick={() => setShowRejectDialog(false)}>×</button>
            </div>
            <div className="modal-body">
              <p>
                <strong>Expense:</strong> {selectedExpense.description}<br />
                <strong>Amount:</strong> {formatCurrency(selectedExpense.totalAmount)}<br />
                <strong>Submitted by:</strong> {selectedExpense.submittedBy}
              </p>
              <div className="warning-box">
                ⚠️ This expense will be rejected. The submitter will be notified.
              </div>
              <div className="form-field">
                <label htmlFor="rejectReason">
                  Reason for Rejection: *
                </label>
                <textarea
                  id="rejectReason"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Please provide a clear reason for rejecting this expense..."
                  rows="4"
                  required
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowRejectDialog(false)}>
                Cancel
              </button>
              <button
                className="btn-reject"
                onClick={handleConfirmReject}
                disabled={!rejectReason.trim()}
              >
                Reject Expense
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Dialog */}
      {showHistoryDialog && selectedExpense && (
        <div className="modal-overlay">
          <div className="modal-dialog modal-large">
            <div className="modal-header">
              <h3>Expense History</h3>
              <button className="modal-close" onClick={() => setShowHistoryDialog(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="expense-details-summary">
                <p><strong>Expense:</strong> {selectedExpense.description}</p>
                <p><strong>Amount:</strong> {formatCurrency(selectedExpense.totalAmount)}</p>
                <p><strong>Submitted by:</strong> {selectedExpense.submittedBy}</p>
                <p><strong>Date:</strong> {formatDate(selectedExpense.date)}</p>
              </div>

              <h4>Approval Timeline</h4>
              <div className="approval-timeline">
                {selectedExpense.approvalHistory && selectedExpense.approvalHistory.length > 0 ? (
                  selectedExpense.approvalHistory.map((action, index) => (
                    <div key={action.id || index} className="timeline-item">
                      <div className="timeline-marker"></div>
                      <div className="timeline-content">
                        <div className="timeline-header">
                          <span className="timeline-action">
                            {action.action === 'submitted' && '📝 Submitted'}
                            {action.action === 'approved' && '✅ Approved'}
                            {action.action === 'rejected' && '❌ Rejected'}
                            {action.action === 'commented' && '💬 Commented'}
                          </span>
                          <span className="timeline-timestamp">
                            {formatTimestamp(action.timestamp)}
                          </span>
                        </div>
                        <div className="timeline-details">
                          <strong>{action.actionBy}</strong> ({action.actionByRole})
                          {action.comment && (
                            <div className="timeline-comment">{action.comment}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p>No history available</p>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowHistoryDialog(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ApproveExpenses
