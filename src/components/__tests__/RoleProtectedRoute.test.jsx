import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import RoleProtectedRoute from '../RoleProtectedRoute'
import { AuthProvider } from '../../context/AuthContext'
import { ROLES, DEPARTMENTS } from '../../utils/constants'
import React from 'react'

// Test component to render inside protected route
const TestComponent = () => <div data-testid="protected-content">Protected Content</div>

// Wrapper with Router and Auth
const renderWithRouter = (component, user = null) => {
  if (user) {
    localStorage.setItem('currentUser', JSON.stringify(user))
  }

  return render(
    <BrowserRouter>
      <AuthProvider>{component}</AuthProvider>
    </BrowserRouter>
  )
}

describe('RoleProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('Authentication Check', () => {
    it('should redirect to login if user is not authenticated', () => {
      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.ADMIN]}>
          <TestComponent />
        </RoleProtectedRoute>
      )

      // Should not render protected content
      expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument()
    })
  })

  describe('Role Authorization', () => {
    it('should render children when user has allowed role', () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.ADMIN]}>
          <TestComponent />
        </RoleProtectedRoute>,
        adminUser
      )

      expect(screen.getByTestId('protected-content')).toBeInTheDocument()
    })

    it('should show access denied when user does not have allowed role', () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.ADMIN]}>
          <TestComponent />
        </RoleProtectedRoute>,
        employeeUser
      )

      expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument()
      expect(screen.getByText('Access Denied')).toBeInTheDocument()
      expect(screen.getByText('You do not have permission to access this page.')).toBeInTheDocument()
    })

    it('should display required and current role in access denied message', () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.ADMIN]}>
          <TestComponent />
        </RoleProtectedRoute>,
        employeeUser
      )

      expect(screen.getByText(/Required role:/)).toBeInTheDocument()
      expect(screen.getByText(/Admin/)).toBeInTheDocument()
      expect(screen.getByText(/Your role:/)).toBeInTheDocument()
      expect(screen.getByText(/Employee/)).toBeInTheDocument()
    })

    it('should render children when user role is in multiple allowed roles', () => {
      const managerUser = {
        id: '3',
        name: 'Manager User',
        email: 'manager@test.com',
        role: ROLES.MANAGER,
        department: DEPARTMENTS.ENGINEERING
      }

      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE]}>
          <TestComponent />
        </RoleProtectedRoute>,
        managerUser
      )

      expect(screen.getByTestId('protected-content')).toBeInTheDocument()
    })

    it('should deny access when user role is not in multiple allowed roles', () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE]}>
          <TestComponent />
        </RoleProtectedRoute>,
        employeeUser
      )

      expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument()
      expect(screen.getByText('Access Denied')).toBeInTheDocument()
    })
  })

  describe('Multiple Roles', () => {
    it('should allow Admin through Admin-only route', () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.ADMIN]}>
          <TestComponent />
        </RoleProtectedRoute>,
        adminUser
      )

      expect(screen.getByTestId('protected-content')).toBeInTheDocument()
    })

    it('should allow Manager through Manager-only route', () => {
      const managerUser = {
        id: '3',
        name: 'Manager User',
        email: 'manager@test.com',
        role: ROLES.MANAGER,
        department: DEPARTMENTS.ENGINEERING
      }

      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.MANAGER]}>
          <TestComponent />
        </RoleProtectedRoute>,
        managerUser
      )

      expect(screen.getByTestId('protected-content')).toBeInTheDocument()
    })

    it('should allow Finance through Finance-only route', () => {
      const financeUser = {
        id: '4',
        name: 'Finance User',
        email: 'finance@test.com',
        role: ROLES.FINANCE,
        department: DEPARTMENTS.FINANCE
      }

      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.FINANCE]}>
          <TestComponent />
        </RoleProtectedRoute>,
        financeUser
      )

      expect(screen.getByTestId('protected-content')).toBeInTheDocument()
    })

    it('should allow Employee through Employee-accessible route', () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.EMPLOYEE, ROLES.MANAGER]}>
          <TestComponent />
        </RoleProtectedRoute>,
        employeeUser
      )

      expect(screen.getByTestId('protected-content')).toBeInTheDocument()
    })
  })

  describe('Access Denied UI', () => {
    it('should provide link back to dashboard in access denied page', () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(
        <RoleProtectedRoute allowedRoles={[ROLES.ADMIN]}>
          <TestComponent />
        </RoleProtectedRoute>,
        employeeUser
      )

      const dashboardLink = screen.getByText('Go to Dashboard')
      expect(dashboardLink).toBeInTheDocument()
      expect(dashboardLink).toHaveAttribute('href', '/dashboard')
    })
  })
})
