import React, { useState, useMemo } from 'react'
import { useAuth } from '../hooks/useAuth'
import { usePermissions } from '../hooks/usePermissions'
import { useExpenseSubmission } from '../hooks/useExpenseSubmission'
import { useSegments } from '../hooks/useSegments'
import { useDepartments } from '../hooks/useDepartments'
import { useCurrency } from '../hooks/useCurrency'
import { Link, useNavigate } from 'react-router-dom'
import {
  PieChart,
  Pie,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  ResponsiveContainer
} from 'recharts'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF6B6B']

function Analytics() {
  const { user, logout } = useAuth()
  const permissions = usePermissions()
  const navigate = useNavigate()
  const { getAllExpenses, getApprovalConfig } = useExpenseSubmission()
  const { segments } = useSegments()
  const { departments } = useDepartments()
  const { formatCurrency, baseCurrency } = useCurrency()

  // Filter states
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [selectedSegment, setSelectedSegment] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')

  // Get all expenses
  const allExpenses = getAllExpenses()
  const approvalConfig = getApprovalConfig()

  // Filter expenses based on user permissions and filters
  const filteredExpenses = useMemo(() => {
    let expenses = allExpenses

    // Role-based filtering
    if (permissions.isEmployee && !permissions.isManager && !permissions.isAdmin && !permissions.isFinance) {
      expenses = expenses.filter(exp => exp.submittedById === user.id)
    } else if (permissions.isManager && !permissions.isAdmin && !permissions.isFinance) {
      expenses = expenses.filter(exp => exp.department === user.department)
    }

    // Apply filters
    if (dateRange.start) {
      expenses = expenses.filter(exp => new Date(exp.submittedAt) >= new Date(dateRange.start))
    }
    if (dateRange.end) {
      expenses = expenses.filter(exp => new Date(exp.submittedAt) <= new Date(dateRange.end))
    }
    if (selectedDepartment) {
      expenses = expenses.filter(exp => exp.department === selectedDepartment)
    }
    if (selectedSegment) {
      expenses = expenses.filter(exp =>
        exp.costSegments?.some(cs => cs.categoryId === selectedSegment)
      )
    }
    if (selectedStatus) {
      expenses = expenses.filter(exp => exp.status === selectedStatus)
    }

    return expenses
  }, [allExpenses, dateRange, selectedDepartment, selectedSegment, selectedStatus, permissions, user])

  // Calculate metrics
  const metrics = useMemo(() => {
    const totalSpend = filteredExpenses.reduce((sum, exp) => sum + (exp.originalAmount || exp.amount || 0), 0)
    const approvedSpend = filteredExpenses
      .filter(exp => exp.status === 'Approved')
      .reduce((sum, exp) => sum + (exp.originalAmount || exp.amount || 0), 0)
    const pendingSpend = filteredExpenses
      .filter(exp => exp.status.includes('Pending'))
      .reduce((sum, exp) => sum + (exp.originalAmount || exp.amount || 0), 0)
    const rejectedSpend = filteredExpenses
      .filter(exp => exp.status === 'Rejected')
      .reduce((sum, exp) => sum + (exp.originalAmount || exp.amount || 0), 0)

    return {
      totalExpenses: filteredExpenses.length,
      totalSpend,
      approvedSpend,
      pendingSpend,
      rejectedSpend,
      averageExpense: filteredExpenses.length > 0 ? totalSpend / filteredExpenses.length : 0
    }
  }, [filteredExpenses])

  // Segment breakdown
  const segmentData = useMemo(() => {
    const segmentMap = new Map()

    filteredExpenses.forEach(expense => {
      if (expense.costSegments && expense.costSegments.length > 0) {
        expense.costSegments.forEach(cs => {
          const current = segmentMap.get(cs.categoryId) || 0
          segmentMap.set(cs.categoryId, current + (cs.amount || 0))
        })
      } else {
        // Legacy expenses without cost segments
        const current = segmentMap.get('other') || 0
        segmentMap.set('other', current + (expense.originalAmount || expense.amount || 0))
      }
    })

    return Array.from(segmentMap.entries())
      .map(([id, amount]) => {
        const segment = segments.find(s => s.id === id)
        return {
          name: segment?.name || 'Other',
          value: amount,
          color: segment?.color || '#9E9E9E'
        }
      })
      .sort((a, b) => b.value - a.value)
  }, [filteredExpenses, segments])

  // Department breakdown
  const departmentData = useMemo(() => {
    const deptMap = new Map()

    filteredExpenses.forEach(expense => {
      const dept = expense.department || 'Unassigned'
      const current = deptMap.get(dept) || 0
      deptMap.set(dept, current + (expense.originalAmount || expense.amount || 0))
    })

    return Array.from(deptMap.entries())
      .map(([name, amount]) => ({
        name,
        amount
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [filteredExpenses])

  // Monthly trend
  const monthlyData = useMemo(() => {
    const monthMap = new Map()

    filteredExpenses.forEach(expense => {
      const date = new Date(expense.submittedAt)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const current = monthMap.get(monthKey) || 0
      monthMap.set(monthKey, current + (expense.originalAmount || expense.amount || 0))
    })

    return Array.from(monthMap.entries())
      .map(([month, amount]) => ({
        month,
        amount
      }))
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6) // Last 6 months
  }, [filteredExpenses])

  // Budget vs Actual (using approval thresholds as rough budget)
  const budgetData = useMemo(() => {
    if (!approvalConfig || !approvalConfig.thresholds) return []

    const segmentBudgets = new Map()

    // Use approval thresholds as proxy for budgets
    segments.forEach(segment => {
      const threshold = approvalConfig.thresholds.financeApprovalThreshold || 1000
      segmentBudgets.set(segment.id, threshold * 10) // Rough estimate
    })

    return segmentData.map(sd => ({
      name: sd.name,
      actual: sd.value,
      budget: segmentBudgets.get(segments.find(s => s.name === sd.name)?.id) || sd.value * 1.2
    }))
  }, [segmentData, approvalConfig, segments])

  // Export to CSV
  const exportToCSV = () => {
    const headers = [
      'Expense ID',
      'Submitted By',
      'Department',
      'Amount',
      'Currency',
      'Status',
      'Submitted Date',
      'Segments',
      'Description'
    ]

    const rows = filteredExpenses.map(exp => [
      exp.id,
      exp.submittedBy,
      exp.department,
      exp.originalAmount || exp.amount,
      exp.originalCurrency || baseCurrency,
      exp.status,
      new Date(exp.submittedAt).toLocaleDateString(),
      exp.costSegments?.map(cs => cs.categoryName).join('; ') || 'N/A',
      exp.description?.replace(/,/g, ';') || ''
    ])

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `expense-report-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  if (!permissions.canViewReports) {
    return (
      <div className="dashboard">
        <div className="dashboard-header">
          <h1>Access Denied</h1>
        </div>
        <div className="dashboard-content">
          <p>You don't have permission to view reports.</p>
          <Link to="/dashboard" className="btn-primary">Back to Dashboard</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Analytics & Reports</h1>
        <div className="user-info">
          <span className="user-name">{user?.name}</span>
          <span className="role-badge">{user?.role}</span>
          <button onClick={handleLogout} className="btn-secondary">Logout</button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="page-actions">
          <Link to="/dashboard" className="btn-secondary">Back to Dashboard</Link>
          <button onClick={exportToCSV} className="btn-primary">Export to CSV</button>
        </div>

        {/* Filters */}
        <div className="filters-section" style={{ marginTop: '20px', padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
          <h3>Filters</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginTop: '15px' }}>
            <div>
              <label>Start Date:</label>
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="form-input"
              />
            </div>
            <div>
              <label>End Date:</label>
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="form-input"
              />
            </div>
            <div>
              <label>Department:</label>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="form-input"
              >
                <option value="">All Departments</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.name}>{dept.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Segment:</label>
              <select
                value={selectedSegment}
                onChange={(e) => setSelectedSegment(e.target.value)}
                className="form-input"
              >
                <option value="">All Segments</option>
                {segments.filter(s => s.isActive).map(seg => (
                  <option key={seg.id} value={seg.id}>{seg.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Status:</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="form-input"
              >
                <option value="">All Statuses</option>
                <option value="Approved">Approved</option>
                <option value="Pending Manager">Pending Manager</option>
                <option value="Pending Finance">Pending Finance</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>
          <button
            onClick={() => {
              setDateRange({ start: '', end: '' })
              setSelectedDepartment('')
              setSelectedSegment('')
              setSelectedStatus('')
            }}
            className="btn-secondary"
            style={{ marginTop: '15px' }}
          >
            Clear Filters
          </button>
        </div>

        {/* High-level Metrics */}
        <div className="metrics-section" style={{ marginTop: '30px' }}>
          <h3>Summary Metrics</h3>
          <div className="metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginTop: '15px' }}>
            <div className="metric-card" style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h4>Total Expenses</h4>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#0088FE' }}>{metrics.totalExpenses}</p>
            </div>
            <div className="metric-card" style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h4>Total Spend</h4>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#00C49F' }}>{formatCurrency(metrics.totalSpend)}</p>
            </div>
            <div className="metric-card" style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h4>Approved</h4>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#82CA9D' }}>{formatCurrency(metrics.approvedSpend)}</p>
            </div>
            <div className="metric-card" style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h4>Pending</h4>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#FFBB28' }}>{formatCurrency(metrics.pendingSpend)}</p>
            </div>
            <div className="metric-card" style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h4>Rejected</h4>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#FF8042' }}>{formatCurrency(metrics.rejectedSpend)}</p>
            </div>
            <div className="metric-card" style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h4>Average Expense</h4>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#8884D8' }}>{formatCurrency(metrics.averageExpense)}</p>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="charts-section" style={{ marginTop: '40px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px' }}>
            {/* Segment Breakdown - Pie Chart */}
            <div className="chart-card" style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h3>Expenses by Segment</h3>
              {segmentData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={segmentData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {segmentData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p style={{ textAlign: 'center', padding: '40px', color: '#999' }}>No data available</p>
              )}
            </div>

            {/* Department Breakdown - Bar Chart */}
            <div className="chart-card" style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h3>Expenses by Department</h3>
              {departmentData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={departmentData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Legend />
                    <Bar dataKey="amount" fill="#0088FE" name="Amount" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p style={{ textAlign: 'center', padding: '40px', color: '#999' }}>No data available</p>
              )}
            </div>

            {/* Monthly Trend - Line Chart */}
            <div className="chart-card" style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h3>Monthly Spending Trend</h3>
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Legend />
                    <Line type="monotone" dataKey="amount" stroke="#00C49F" strokeWidth={2} name="Amount" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p style={{ textAlign: 'center', padding: '40px', color: '#999' }}>No data available</p>
              )}
            </div>

            {/* Budget vs Actual - Bar Chart */}
            <div className="chart-card" style={{ padding: '20px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <h3>Budget vs Actual by Segment</h3>
              {budgetData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={budgetData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Legend />
                    <Bar dataKey="budget" fill="#82CA9D" name="Budget (Estimated)" />
                    <Bar dataKey="actual" fill="#FF8042" name="Actual" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p style={{ textAlign: 'center', padding: '40px', color: '#999' }}>No data available</p>
              )}
            </div>
          </div>
        </div>

        {/* Detailed Expense List */}
        <div className="expense-list-section" style={{ marginTop: '40px' }}>
          <h3>Detailed Expense Report ({filteredExpenses.length} expenses)</h3>
          <div style={{ overflowX: 'auto', marginTop: '15px' }}>
            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff' }}>
              <thead>
                <tr style={{ backgroundColor: '#f5f5f5', borderBottom: '2px solid #ddd' }}>
                  <th style={{ padding: '12px', textAlign: 'left' }}>ID</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Date</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Submitted By</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Department</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Amount</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Segments</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.length > 0 ? (
                  filteredExpenses.map(exp => (
                    <tr key={exp.id} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '12px' }}>{exp.id}</td>
                      <td style={{ padding: '12px' }}>{new Date(exp.submittedAt).toLocaleDateString()}</td>
                      <td style={{ padding: '12px' }}>{exp.submittedBy}</td>
                      <td style={{ padding: '12px' }}>{exp.department}</td>
                      <td style={{ padding: '12px' }}>{formatCurrency(exp.originalAmount || exp.amount)} {exp.originalCurrency || ''}</td>
                      <td style={{ padding: '12px' }}>
                        {exp.costSegments?.map(cs => cs.categoryName).join(', ') || 'N/A'}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span className={`status-badge status-${exp.status.toLowerCase().replace(/\s+/g, '-')}`}>
                          {exp.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" style={{ padding: '40px', textAlign: 'center', color: '#999' }}>
                      No expenses found matching your filters
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Analytics
