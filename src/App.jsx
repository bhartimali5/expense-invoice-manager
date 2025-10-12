import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { DepartmentProvider } from './context/DepartmentContext'
import { ExpenseSubmissionProvider } from './context/ExpenseSubmissionContext'
import { CurrencyProvider } from './context/CurrencyContext'
import PrivateRoute from './components/PrivateRoute'
import RoleProtectedRoute from './components/RoleProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import UserManagement from './pages/UserManagement'
import DepartmentManagement from './pages/DepartmentManagement'
import MyTeam from './pages/MyTeam'
import ApproveExpenses from './pages/ApproveExpenses'
import FinanceSettings from './pages/FinanceSettings'
import SubmitExpense from './pages/SubmitExpense'
import { ROLES } from './utils/constants'

function App() {
  return (
    <AuthProvider>
      <DepartmentProvider>
        <CurrencyProvider>
          <ExpenseSubmissionProvider>
            <Router>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/dashboard"
                element={
                  <PrivateRoute>
                    <Dashboard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/users"
                element={
                  <PrivateRoute>
                    <RoleProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                      <UserManagement />
                    </RoleProtectedRoute>
                  </PrivateRoute>
                }
              />
              <Route
                path="/departments"
                element={
                  <PrivateRoute>
                    <RoleProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                      <DepartmentManagement />
                    </RoleProtectedRoute>
                  </PrivateRoute>
                }
              />
              <Route
                path="/my-team"
                element={
                  <PrivateRoute>
                    <RoleProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MANAGER]}>
                      <MyTeam />
                    </RoleProtectedRoute>
                  </PrivateRoute>
                }
              />
              <Route
                path="/approve-expenses"
                element={
                  <PrivateRoute>
                    <RoleProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE]}>
                      <ApproveExpenses />
                    </RoleProtectedRoute>
                  </PrivateRoute>
                }
              />
              <Route
                path="/finance-settings"
                element={
                  <PrivateRoute>
                    <RoleProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.FINANCE]}>
                      <FinanceSettings />
                    </RoleProtectedRoute>
                  </PrivateRoute>
                }
              />
              <Route
                path="/submit-expense"
                element={
                  <PrivateRoute>
                    <SubmitExpense />
                  </PrivateRoute>
                }
              />
              <Route path="/" element={<Navigate to="/login" replace />} />
            </Routes>
            </Router>
          </ExpenseSubmissionProvider>
        </CurrencyProvider>
      </DepartmentProvider>
    </AuthProvider>
  )
}

export default App
