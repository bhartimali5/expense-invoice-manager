import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { usePermissions } from '../usePermissions'
import { AuthProvider } from '../../context/AuthContext'
import { ROLES, DEPARTMENTS } from '../../utils/constants'
import React from 'react'

// Wrapper component to provide AuthContext
const createWrapper = (user) => {
  // Mock localStorage with a user
  if (user) {
    localStorage.setItem('currentUser', JSON.stringify(user))
  }

  return ({ children }) => <AuthProvider>{children}</AuthProvider>
}

describe('usePermissions', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('Admin Permissions', () => {
    it('should return all permissions for Admin role', () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      const { result } = renderHook(() => usePermissions(), {
        wrapper: createWrapper(adminUser)
      })

      expect(result.current.canManageUsers).toBe(true)
      expect(result.current.canSubmitExpenses).toBe(true)
      expect(result.current.canApproveExpenses).toBe(true)
      expect(result.current.canViewAllExpenses).toBe(true)
      expect(result.current.canViewReports).toBe(true)
      expect(result.current.role).toBe(ROLES.ADMIN)
      expect(result.current.isAdmin).toBe(true)
      expect(result.current.isEmployee).toBe(false)
      expect(result.current.isManager).toBe(false)
      expect(result.current.isFinance).toBe(false)
    })

    it('should have hasPermission function return true for admin permissions', () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      const { result } = renderHook(() => usePermissions(), {
        wrapper: createWrapper(adminUser)
      })

      expect(result.current.hasPermission('canManageUsers')).toBe(true)
      expect(result.current.hasPermission('canApproveExpenses')).toBe(true)
      expect(result.current.hasPermission('canViewReports')).toBe(true)
    })
  })

  describe('Employee Permissions', () => {
    it('should return limited permissions for Employee role', () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      const { result } = renderHook(() => usePermissions(), {
        wrapper: createWrapper(employeeUser)
      })

      expect(result.current.canManageUsers).toBe(false)
      expect(result.current.canSubmitExpenses).toBe(true)
      expect(result.current.canApproveExpenses).toBe(false)
      expect(result.current.canViewAllExpenses).toBe(false)
      expect(result.current.canViewReports).toBe(false)
      expect(result.current.role).toBe(ROLES.EMPLOYEE)
      expect(result.current.isEmployee).toBe(true)
      expect(result.current.isAdmin).toBe(false)
      expect(result.current.isManager).toBe(false)
      expect(result.current.isFinance).toBe(false)
    })

    it('should have hasPermission function return false for restricted permissions', () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      const { result } = renderHook(() => usePermissions(), {
        wrapper: createWrapper(employeeUser)
      })

      expect(result.current.hasPermission('canManageUsers')).toBe(false)
      expect(result.current.hasPermission('canApproveExpenses')).toBe(false)
      expect(result.current.hasPermission('canViewAllExpenses')).toBe(false)
      expect(result.current.hasPermission('canSubmitExpenses')).toBe(true)
    })
  })

  describe('Manager Permissions', () => {
    it('should return manager-level permissions', () => {
      const managerUser = {
        id: '3',
        name: 'Manager User',
        email: 'manager@test.com',
        role: ROLES.MANAGER,
        department: DEPARTMENTS.ENGINEERING
      }

      const { result } = renderHook(() => usePermissions(), {
        wrapper: createWrapper(managerUser)
      })

      expect(result.current.canManageUsers).toBe(false)
      expect(result.current.canSubmitExpenses).toBe(true)
      expect(result.current.canApproveExpenses).toBe(true)
      expect(result.current.canViewAllExpenses).toBe(false) // Only their department
      expect(result.current.canViewReports).toBe(true)
      expect(result.current.role).toBe(ROLES.MANAGER)
      expect(result.current.isManager).toBe(true)
      expect(result.current.isAdmin).toBe(false)
      expect(result.current.isEmployee).toBe(false)
      expect(result.current.isFinance).toBe(false)
    })
  })

  describe('Finance Permissions', () => {
    it('should return finance-level permissions', () => {
      const financeUser = {
        id: '4',
        name: 'Finance User',
        email: 'finance@test.com',
        role: ROLES.FINANCE,
        department: DEPARTMENTS.FINANCE
      }

      const { result } = renderHook(() => usePermissions(), {
        wrapper: createWrapper(financeUser)
      })

      expect(result.current.canManageUsers).toBe(false)
      expect(result.current.canSubmitExpenses).toBe(false) // Finance reviews, doesn't submit
      expect(result.current.canApproveExpenses).toBe(true)
      expect(result.current.canViewAllExpenses).toBe(true)
      expect(result.current.canViewReports).toBe(true)
      expect(result.current.role).toBe(ROLES.FINANCE)
      expect(result.current.isFinance).toBe(true)
      expect(result.current.isAdmin).toBe(false)
      expect(result.current.isEmployee).toBe(false)
      expect(result.current.isManager).toBe(false)
    })
  })

  describe('No User Logged In', () => {
    it('should return default permissions when no user is logged in', () => {
      const { result } = renderHook(() => usePermissions(), {
        wrapper: createWrapper(null)
      })

      // When no user is logged in, getUserPermissions returns Employee permissions as default
      expect(result.current.canManageUsers).toBe(false)
      expect(result.current.canSubmitExpenses).toBe(true) // Default employee permission
      expect(result.current.canApproveExpenses).toBe(false)
      expect(result.current.canViewAllExpenses).toBe(false)
      expect(result.current.canViewReports).toBe(false)
      expect(result.current.role).toBeUndefined()
      expect(result.current.isAdmin).toBe(false)
      expect(result.current.isEmployee).toBe(false)
      expect(result.current.isManager).toBe(false)
      expect(result.current.isFinance).toBe(false)
    })
  })

  describe('Role Helpers', () => {
    it('should correctly identify each role type', () => {
      const roles = [
        { role: ROLES.ADMIN, isAdmin: true },
        { role: ROLES.EMPLOYEE, isEmployee: true },
        { role: ROLES.MANAGER, isManager: true },
        { role: ROLES.FINANCE, isFinance: true }
      ]

      roles.forEach(({ role, ...expectedFlags }) => {
        const user = {
          id: '1',
          name: 'Test User',
          email: 'test@test.com',
          role: role,
          department: DEPARTMENTS.ADMIN
        }

        const { result } = renderHook(() => usePermissions(), {
          wrapper: createWrapper(user)
        })

        Object.keys(expectedFlags).forEach(flag => {
          expect(result.current[flag]).toBe(true)
        })
      })
    })
  })
})
