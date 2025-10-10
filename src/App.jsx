import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { DepartmentProvider } from './context/DepartmentContext'
import PrivateRoute from './components/PrivateRoute'
import RoleProtectedRoute from './components/RoleProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import UserManagement from './pages/UserManagement'
import DepartmentManagement from './pages/DepartmentManagement'
import { ROLES } from './utils/constants'

function App() {
  return (
    <AuthProvider>
      <DepartmentProvider>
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
            <Route path="/" element={<Navigate to="/login" replace />} />
          </Routes>
        </Router>
      </DepartmentProvider>
    </AuthProvider>
  )
}

export default App
