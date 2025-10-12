import React from 'react'
import { useAuth } from '../hooks/useAuth'
import { usePermissions } from '../hooks/usePermissions'
import { useNavigate, Link } from 'react-router-dom'

function Dashboard() {
  const { user, logout } = useAuth()
  const permissions = usePermissions()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Expense & Invoice Manager</h1>
        <div className="user-info">
          <div className="user-details">
            <span className="user-name">Welcome, {user?.name}!</span>
            <span className="role-badge role-{user?.role?.toLowerCase()}">{user?.role}</span>
            <span className="department-badge">{user?.department}</span>
          </div>
          <button onClick={handleLogout} className="btn-secondary">Logout</button>
        </div>
      </div>

      <div className="dashboard-content">
        <h2>Dashboard</h2>

        <div className="user-profile">
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Role:</strong> {user?.role}</p>
          <p><strong>Department:</strong> {user?.department}</p>
        </div>

        <div className="dashboard-actions">
          <h3>Available Actions</h3>
          <div className="action-cards">
            {permissions.canSubmitExpenses && (
              <div className="action-card">
                <h4>Submit Expense</h4>
                <p>Create and submit expense reports</p>
                <Link to="/submit-expense" className="btn-primary">Submit Expense</Link>
              </div>
            )}

            {permissions.canApproveExpenses && (
              <div className="action-card">
                <h4>Approve Expenses</h4>
                <p>Review and approve {permissions.isAdmin || permissions.isFinance ? 'all' : 'team'} expenses</p>
                <Link to="/approve-expenses" className="btn-primary">View Pending</Link>
              </div>
            )}

            {permissions.canViewReports && (
              <div className="action-card">
                <h4>View Reports</h4>
                <p>Access expense reports and analytics</p>
                <button className="btn-primary">View Reports</button>
              </div>
            )}

            {permissions.canManageUsers && (
              <div className="action-card">
                <h4>Manage Users</h4>
                <p>Manage user roles and departments</p>
                <Link to="/users" className="btn-primary">Manage Users</Link>
              </div>
            )}

            {permissions.canManageDepartments && (
              <div className="action-card">
                <h4>Manage Departments</h4>
                <p>Create and manage departments/cost centers</p>
                <Link to="/departments" className="btn-primary">Manage Departments</Link>
              </div>
            )}

            {permissions.isAdmin && (
              <div className="action-card">
                <h4>Manage Segments</h4>
                <p>Create and manage cost categories (segments)</p>
                <Link to="/segments" className="btn-primary">Manage Segments</Link>
              </div>
            )}

            {(permissions.isManager || permissions.isAdmin) && (
              <div className="action-card">
                <h4>My Team</h4>
                <p>View employees in your department</p>
                <Link to="/my-team" className="btn-primary">View Team</Link>
              </div>
            )}

            {(permissions.isFinance || permissions.isAdmin) && (
              <div className="action-card">
                <h4>Finance Settings</h4>
                <p>Configure expense policies and thresholds</p>
                <Link to="/finance-settings" className="btn-primary">Manage Settings</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
