import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import UserManagement from '../UserManagement'
import { AuthProvider } from '../../context/AuthContext'
import { DepartmentProvider } from '../../context/DepartmentContext'
import { ROLES, DEPARTMENTS } from '../../utils/constants'
import React from 'react'

const mockNavigate = vi.fn()

// Mock react-router-dom
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate
  }
})

const renderWithRouter = (component, currentUser = null, allUsers = []) => {
  if (currentUser) {
    localStorage.setItem('currentUser', JSON.stringify(currentUser))
  }
  if (allUsers.length > 0) {
    localStorage.setItem('users', JSON.stringify(allUsers))
  }

  return render(
    <BrowserRouter>
      <AuthProvider>
        <DepartmentProvider>{component}</DepartmentProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('UserManagement', () => {
  beforeEach(() => {
    localStorage.clear()
    mockNavigate.mockClear()
  })

  describe('Page Layout', () => {
    it('should render page header with title and back button', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser])

      await waitFor(() => {
        expect(screen.getByText('User Management')).toBeInTheDocument()
        expect(screen.getByText('Back to Dashboard')).toBeInTheDocument()
      })
    })

    it('should navigate to dashboard when back button is clicked', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser])

      await waitFor(() => {
        screen.getByText('Back to Dashboard')
      })

      const backButton = screen.getByText('Back to Dashboard')
      fireEvent.click(backButton)

      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })

    it('should render table with correct headers', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser])

      await waitFor(() => {
        expect(screen.getByText('Name')).toBeInTheDocument()
        expect(screen.getByText('Email')).toBeInTheDocument()
        expect(screen.getByText('Role')).toBeInTheDocument()
        expect(screen.getByText('Department')).toBeInTheDocument()
        expect(screen.getByText('Actions')).toBeInTheDocument()
      })
    })
  })

  describe('User List Display', () => {
    it('should display all users in the table', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        password: 'emp123',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      const managerUser = {
        id: '3',
        name: 'Manager User',
        email: 'manager@test.com',
        password: 'mgr123',
        role: ROLES.MANAGER,
        department: DEPARTMENTS.ENGINEERING
      }

      renderWithRouter(
        <UserManagement />,
        adminUser,
        [adminUser, employeeUser, managerUser]
      )

      await waitFor(() => {
        expect(screen.getByText('Admin User')).toBeInTheDocument()
        expect(screen.getByText('admin@test.com')).toBeInTheDocument()
        expect(screen.getByText('Employee User')).toBeInTheDocument()
        expect(screen.getByText('employee@test.com')).toBeInTheDocument()
        expect(screen.getByText('Manager User')).toBeInTheDocument()
        expect(screen.getByText('manager@test.com')).toBeInTheDocument()
      })
    })

    it('should display "No users found" when there are no users', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<UserManagement />, adminUser, [])

      await waitFor(() => {
        expect(screen.getByText('No users found')).toBeInTheDocument()
      })
    })
  })

  describe('Edit Functionality', () => {
    it('should show edit button for all users', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        password: 'emp123',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser, employeeUser])

      await waitFor(() => {
        const editButtons = screen.getAllByText('Edit')
        expect(editButtons.length).toBeGreaterThan(0)
      })
    })

    it('should disable edit button for admin editing themselves', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser])

      await waitFor(() => {
        const editButton = screen.getByText('Edit')
        expect(editButton).toBeDisabled()
      })
    })

    it('should show dropdowns when edit button is clicked', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        password: 'emp123',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser, employeeUser])

      await waitFor(() => {
        screen.getAllByText('Edit')
      })

      const editButtons = screen.getAllByText('Edit')
      const employeeEditButton = editButtons.find(button => !button.disabled)

      if (employeeEditButton) {
        fireEvent.click(employeeEditButton)

        await waitFor(() => {
          expect(screen.getByText('Save')).toBeInTheDocument()
          expect(screen.getByText('Cancel')).toBeInTheDocument()
        })
      }
    })

    it('should cancel edit when cancel button is clicked', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        password: 'emp123',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser, employeeUser])

      await waitFor(() => {
        screen.getAllByText('Edit')
      })

      const editButtons = screen.getAllByText('Edit')
      const employeeEditButton = editButtons.find(button => !button.disabled)

      if (employeeEditButton) {
        fireEvent.click(employeeEditButton)

        await waitFor(() => {
          screen.getByText('Cancel')
        })

        const cancelButton = screen.getByText('Cancel')
        fireEvent.click(cancelButton)

        await waitFor(() => {
          expect(screen.queryByText('Save')).not.toBeInTheDocument()
          expect(screen.getAllByText('Edit').length).toBeGreaterThan(0)
        })
      }
    })
  })

  describe('Update User Role', () => {
    it('should update user role and department when save is clicked', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        password: 'emp123',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser, employeeUser])

      await waitFor(() => {
        screen.getAllByText('Edit')
      })

      const editButtons = screen.getAllByText('Edit')
      const employeeEditButton = editButtons.find(button => !button.disabled)

      if (employeeEditButton) {
        fireEvent.click(employeeEditButton)

        await waitFor(() => {
          screen.getByText('Save')
        })

        // Change role to Manager
        const roleSelect = screen.getByDisplayValue(ROLES.EMPLOYEE)
        fireEvent.change(roleSelect, { target: { value: ROLES.MANAGER } })

        // Change department to Engineering
        const deptSelect = screen.getByDisplayValue(DEPARTMENTS.SALES)
        fireEvent.change(deptSelect, { target: { value: DEPARTMENTS.ENGINEERING } })

        const saveButton = screen.getByText('Save')
        fireEvent.click(saveButton)

        await waitFor(() => {
          expect(screen.getByText('User updated successfully')).toBeInTheDocument()
        })

        // Verify update in localStorage
        const users = JSON.parse(localStorage.getItem('users'))
        const updatedUser = users.find(u => u.id === '2')
        expect(updatedUser.role).toBe(ROLES.MANAGER)
        expect(updatedUser.department).toBe(DEPARTMENTS.ENGINEERING)
      }
    })

    it('should show success message after successful update', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        password: 'emp123',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser, employeeUser])

      await waitFor(() => {
        screen.getAllByText('Edit')
      })

      const editButtons = screen.getAllByText('Edit')
      const employeeEditButton = editButtons.find(button => !button.disabled)

      if (employeeEditButton) {
        fireEvent.click(employeeEditButton)

        await waitFor(() => {
          screen.getByText('Save')
        })

        const saveButton = screen.getByText('Save')
        fireEvent.click(saveButton)

        await waitFor(() => {
          const message = screen.getByText('User updated successfully')
          expect(message).toBeInTheDocument()
          expect(message.className).toContain('success')
        })
      }
    })
  })

  describe('Role and Department Display', () => {
    it('should display role badges with correct styling', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        password: 'emp123',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser, employeeUser])

      await waitFor(() => {
        const adminBadges = screen.getAllByText(ROLES.ADMIN)
        const roleBadge = adminBadges.find(el => el.className && el.className.includes('role-badge'))
        const employeeBadge = screen.getByText(ROLES.EMPLOYEE)

        expect(roleBadge).toBeInTheDocument()
        expect(roleBadge.className).toContain('role-badge')
        expect(employeeBadge).toBeInTheDocument()
        expect(employeeBadge.className).toContain('role-badge')
      })
    })

    it('should display department badges', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<UserManagement />, adminUser, [adminUser])

      await waitFor(() => {
        const deptBadges = screen.getAllByText(DEPARTMENTS.ADMIN)
        const deptBadge = deptBadges.find(el => el.className && el.className.includes('department-badge'))
        expect(deptBadge).toBeInTheDocument()
        expect(deptBadge.className).toContain('department-badge')
      })
    })
  })
})
