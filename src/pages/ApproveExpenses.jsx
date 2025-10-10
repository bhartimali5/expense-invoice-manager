import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { usePermissions } from '../hooks/usePermissions'

// Mock expense data for demonstration
const MOCK_EXPENSES = [
  {
    id: 'exp-001',
    submittedBy: 'Alice Johnson',
    submittedById: 'user-001',
    department: 'Engineering',
    amount: 450.00,
    category: 'Travel',
    description: 'Client meeting in San Francisco',
    date: '2025-10-05',
    status: 'pending',
    submittedAt: '2025-10-05T10:30:00Z'
  },
  {
    id: 'exp-002',
    submittedBy: 'Bob Smith',
    submittedById: 'user-002',
    department: 'Marketing',
    amount: 125.50,
    category: 'Meals',
    description: 'Team lunch with partners',
    date: '2025-10-07',
    status: 'pending',
    submittedAt: '2025-10-07T14:20:00Z'
  },
  {
    id: 'exp-003',
    submittedBy: 'Carol Davis',
    submittedById: 'user-003',
    department: 'Engineering',
    amount: 89.99,
    category: 'Office Supplies',
    description: 'Ergonomic keyboard and mouse',
    date: '2025-10-08',
    status: 'pending',
    submittedAt: '2025-10-08T09:15:00Z'
  },
  {
    id: 'exp-004',
    submittedBy: 'David Lee',
    submittedById: 'user-004',
    department: 'Sales',
    amount: 1250.00,
    category: 'Travel',
    description: 'Conference attendance - New York',
    date: '2025-10-06',
    status: 'pending',
    submittedAt: '2025-10-06T16:45:00Z'
  },
  {
    id: 'exp-005',
    submittedBy: 'Emma Wilson',
    submittedById: 'user-005',
    department: 'Marketing',
    amount: 320.00,
    category: 'Software',
    description: 'Design tools subscription',
    date: '2025-10-09',
    status: 'pending',
    submittedAt: '2025-10-09T11:30:00Z'
  }
]

function ApproveExpenses() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const permissions = usePermissions()
  const [expenses, setExpenses] = useState(MOCK_EXPENSES)
  const [message, setMessage] = useState(null)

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
    setExpenses(prevExpenses =>
      prevExpenses.map(exp =>
        exp.id === expenseId
          ? { ...exp, status: 'approved', approvedBy: user.name, approvedAt: new Date().toISOString() }
          : exp
      )
    )
    setMessage({ type: 'success', text: 'Expense approved successfully!' })
    setTimeout(() => setMessage(null), 3000)
  }

  const handleReject = (expenseId) => {
    setExpenses(prevExpenses =>
      prevExpenses.map(exp =>
        exp.id === expenseId
          ? { ...exp, status: 'rejected', approvedBy: user.name, approvedAt: new Date().toISOString() }
          : exp
      )
    )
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

  const filteredExpenses = getFilteredExpenses()
  const totalPendingAmount = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0)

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
                      <span className="category-badge">{expense.category}</span>
                    </td>
                    <td className="expense-description">{expense.description}</td>
                    <td>{formatDate(expense.date)}</td>
                    <td className="expense-amount">{formatCurrency(expense.amount)}</td>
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
