import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import { DepartmentProvider, DepartmentContext } from '../DepartmentContext'
import { DEFAULT_DEPARTMENTS, DEPARTMENTS } from '../../utils/constants'
import React, { useContext } from 'react'

// Test component to access context
const TestComponent = ({ onMount }) => {
  const dept = useContext(DepartmentContext)

  React.useEffect(() => {
    if (onMount) {
      onMount(dept)
    }
  }, [dept, onMount])

  return (
    <div>
      <div data-testid="dept-count">{dept.departments.length}</div>
    </div>
  )
}

describe('DepartmentContext', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('Initialization', () => {
    it('should initialize with default departments', async () => {
      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(dept) => contextValue = dept} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
        expect(contextValue.departments.length).toBeGreaterThan(0)
      })

      // Check that Admin and Unassigned (default departments) are present
      const adminDept = contextValue.departments.find(d => d.name === 'Admin')
      const unassignedDept = contextValue.departments.find(d => d.name === 'Unassigned')

      expect(adminDept).toBeDefined()
      expect(adminDept.isDefault).toBe(true)
      expect(unassignedDept).toBeDefined()
      expect(unassignedDept.isDefault).toBe(true)
    })

    it('should load departments from localStorage if they exist', async () => {
      const customDepts = [
        { id: '1', name: 'Custom Dept', isDefault: false, createdAt: new Date().toISOString() }
      ]
      localStorage.setItem('departments', JSON.stringify(customDepts))

      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(dept) => contextValue = dept} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue.departments).toEqual(customDepts)
      })
    })
  })

  describe('Create Department', () => {
    it('should create a new department successfully', async () => {
      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(dept) => contextValue = dept} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let result
      await act(async () => {
        result = contextValue.createDepartment('New Department')
      })

      expect(result.success).toBe(true)
      expect(result.message).toContain('created successfully')
      expect(result.department).toBeDefined()
      expect(result.department.name).toBe('New Department')
      expect(result.department.isDefault).toBe(false)
    })

    it('should not allow duplicate department names', async () => {
      const existingDept = {
        id: '1',
        name: 'Existing Dept',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      localStorage.setItem('departments', JSON.stringify([existingDept]))

      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(dept) => contextValue = dept} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let result
      await act(async () => {
        result = contextValue.createDepartment('Existing Dept')
      })

      expect(result.success).toBe(false)
      expect(result.message).toContain('already exists')
    })

    it('should trim whitespace from department names', async () => {
      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(dept) => contextValue = dept} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let result
      await act(async () => {
        result = contextValue.createDepartment('  Trimmed Dept  ')
      })

      expect(result.success).toBe(true)
      expect(result.department.name).toBe('Trimmed Dept')
    })
  })

  describe('Update Department', () => {
    it('should update department name successfully', async () => {
      const dept = {
        id: '1',
        name: 'Old Name',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      localStorage.setItem('departments', JSON.stringify([dept]))

      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(ctx) => contextValue = ctx} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let result
      await act(async () => {
        result = contextValue.updateDepartment('1', 'New Name')
      })

      expect(result.success).toBe(true)
      expect(result.message).toContain('updated successfully')

      // Check localStorage was updated
      const updated = JSON.parse(localStorage.getItem('departments'))
      expect(updated[0].name).toBe('New Name')
    })

    it('should not allow updating default departments', async () => {
      const dept = {
        id: '1',
        name: 'Admin',
        isDefault: true,
        createdAt: new Date().toISOString()
      }
      localStorage.setItem('departments', JSON.stringify([dept]))

      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(ctx) => contextValue = ctx} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let result
      await act(async () => {
        result = contextValue.updateDepartment('1', 'New Name')
      })

      expect(result.success).toBe(false)
      expect(result.message).toContain('Cannot rename default')
    })

    it('should update users when department is renamed', async () => {
      const dept = {
        id: '1',
        name: 'Old Dept',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      const user = {
        id: '1',
        name: 'Test User',
        email: 'test@example.com',
        department: 'Old Dept'
      }
      localStorage.setItem('departments', JSON.stringify([dept]))
      localStorage.setItem('users', JSON.stringify([user]))

      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(ctx) => contextValue = ctx} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      await act(async () => {
        contextValue.updateDepartment('1', 'New Dept')
      })

      // Check users were updated
      const updatedUsers = JSON.parse(localStorage.getItem('users'))
      expect(updatedUsers[0].department).toBe('New Dept')
    })
  })

  describe('Delete Department', () => {
    it('should delete department successfully if no users assigned', async () => {
      const dept = {
        id: '1',
        name: 'Empty Dept',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      localStorage.setItem('departments', JSON.stringify([dept]))
      localStorage.setItem('users', JSON.stringify([]))

      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(ctx) => contextValue = ctx} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let result
      await act(async () => {
        result = contextValue.deleteDepartment('1')
      })

      expect(result.success).toBe(true)
      expect(result.message).toContain('deleted successfully')

      // Check localStorage
      const remaining = JSON.parse(localStorage.getItem('departments'))
      expect(remaining).toHaveLength(0)
    })

    it('should not delete default departments', async () => {
      const dept = {
        id: '1',
        name: 'Admin',
        isDefault: true,
        createdAt: new Date().toISOString()
      }
      localStorage.setItem('departments', JSON.stringify([dept]))

      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(ctx) => contextValue = ctx} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let result
      await act(async () => {
        result = contextValue.deleteDepartment('1')
      })

      expect(result.success).toBe(false)
      expect(result.message).toContain('Cannot delete default')
    })

    it('should not delete department with assigned users', async () => {
      const dept = {
        id: '1',
        name: 'Busy Dept',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      const user = {
        id: '1',
        name: 'Test User',
        email: 'test@example.com',
        department: 'Busy Dept'
      }
      localStorage.setItem('departments', JSON.stringify([dept]))
      localStorage.setItem('users', JSON.stringify([user]))

      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(ctx) => contextValue = ctx} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let result
      await act(async () => {
        result = contextValue.deleteDepartment('1')
      })

      expect(result.success).toBe(false)
      expect(result.message).toContain('Cannot delete department with')
      expect(result.message).toContain('assigned user')
    })
  })

  describe('Get Users By Department', () => {
    it('should return users in specific department', async () => {
      const users = [
        { id: '1', name: 'User 1', email: 'user1@test.com', department: 'Sales' },
        { id: '2', name: 'User 2', email: 'user2@test.com', department: 'Engineering' },
        { id: '3', name: 'User 3', email: 'user3@test.com', department: 'Sales' }
      ]
      localStorage.setItem('users', JSON.stringify(users))

      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(ctx) => contextValue = ctx} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const salesUsers = contextValue.getUsersByDepartment('Sales')
      expect(salesUsers).toHaveLength(2)
      expect(salesUsers[0].name).toBe('User 1')
      expect(salesUsers[1].name).toBe('User 3')
    })
  })

  describe('Get Department Stats', () => {
    it('should return stats with user counts', async () => {
      const depts = [
        { id: '1', name: 'Sales', isDefault: false, createdAt: new Date().toISOString() },
        { id: '2', name: 'Engineering', isDefault: false, createdAt: new Date().toISOString() }
      ]
      const users = [
        { id: '1', name: 'User 1', email: 'user1@test.com', role: 'Employee', department: 'Sales' },
        { id: '2', name: 'User 2', email: 'user2@test.com', role: 'Manager', department: 'Engineering' },
        { id: '3', name: 'User 3', email: 'user3@test.com', role: 'Employee', department: 'Sales' }
      ]
      localStorage.setItem('departments', JSON.stringify(depts))
      localStorage.setItem('users', JSON.stringify(users))

      let contextValue
      render(
        <DepartmentProvider>
          <TestComponent onMount={(ctx) => contextValue = ctx} />
        </DepartmentProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const stats = contextValue.getDepartmentStats()

      const salesStat = stats.find(s => s.name === 'Sales')
      const engStat = stats.find(s => s.name === 'Engineering')

      expect(salesStat.userCount).toBe(2)
      expect(salesStat.users).toHaveLength(2)
      expect(engStat.userCount).toBe(1)
      expect(engStat.users).toHaveLength(1)
    })
  })
})
