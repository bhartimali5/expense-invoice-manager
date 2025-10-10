import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function RoleProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated } = useAuth()

  // First check if user is authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Then check if user's role is allowed
  if (!allowedRoles.includes(user?.role)) {
    return (
      <div className="access-denied">
        <h2>Access Denied</h2>
        <p>You do not have permission to access this page.</p>
        <p>Required role: {allowedRoles.join(' or ')}</p>
        <p>Your role: {user?.role}</p>
        <a href="/dashboard">Go to Dashboard</a>
      </div>
    )
  }

  return children
}

export default RoleProtectedRoute
