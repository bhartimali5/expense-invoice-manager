import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { DepartmentProvider } from './context/DepartmentContext'
import { ExpenseSubmissionProvider } from './context/ExpenseSubmissionContext'
import { CurrencyProvider } from './context/CurrencyContext'
import { SegmentProvider } from './context/SegmentContext'
import { NotificationProvider } from './context/NotificationContext'
import PrivateRoute from './components/PrivateRoute'
import RoleProtectedRoute from './components/RoleProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import UserManagement from './pages/UserManagement'
import DepartmentManagement from './pages/DepartmentManagement'
import SegmentManagement from './pages/SegmentManagement'
import MyTeam from './pages/MyTeam'
import ApproveExpenses from './pages/ApproveExpenses'
import FinanceSettings from './pages/FinanceSettings'
import SubmitExpense from './pages/SubmitExpense'
import MyExpenses from './pages/MyExpenses'
import ApprovalSettings from './pages/ApprovalSettings'
import Analytics from './pages/Analytics'
import { ROLES } from './utils/constants'

function App() {
  return (
    <AuthProvider>
      <DepartmentProvider>
        <SegmentProvider>
          <CurrencyProvider>
            <NotificationProvider>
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
                path="/segments"
                element={
                  <PrivateRoute>
                    <RoleProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                      <SegmentManagement />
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
              <Route
                path="/my-expenses"
                element={
                  <PrivateRoute>
                    <MyExpenses />
                  </PrivateRoute>
                }
              />
              <Route
                path="/approval-settings"
                element={
                  <PrivateRoute>
                    <RoleProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                      <ApprovalSettings />
                    </RoleProtectedRoute>
                  </PrivateRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <PrivateRoute>
                    <Analytics />
                  </PrivateRoute>
                }
              />
              <Route path="/" element={<Navigate to="/login" replace />} />
            </Routes>
                </Router>
              </ExpenseSubmissionProvider>
            </NotificationProvider>
          </CurrencyProvider>
        </SegmentProvider>
      </DepartmentProvider>
    </AuthProvider>
  )
}

export default App
