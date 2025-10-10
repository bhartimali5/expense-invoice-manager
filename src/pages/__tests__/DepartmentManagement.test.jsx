import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import DepartmentManagement from '../DepartmentManagement'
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

const renderWithProviders = (component, departments = null) => {
  // If departments are provided, set them in localStorage before rendering
  if (departments) {
    localStorage.setItem('departments', JSON.stringify(departments))
  }

  return render(
    <BrowserRouter>
      <DepartmentProvider>{component}</DepartmentProvider>
    </BrowserRouter>
  )
}

describe('DepartmentManagement', () => {
  beforeEach(() => {
    localStorage.clear()
    mockNavigate.mockClear()
  })

  describe('Page Layout', () => {
    it('should render page header with title and buttons', async () => {
      renderWithProviders(<DepartmentManagement />)

      await waitFor(() => {
        expect(screen.getByText('Department Management')).toBeInTheDocument()
        expect(screen.getByText('+ Create Department')).toBeInTheDocument()
        expect(screen.getByText('Back to Dashboard')).toBeInTheDocument()
      })
    })

    it('should navigate to dashboard when back button is clicked', async () => {
      renderWithProviders(<DepartmentManagement />)

      await waitFor(() => {
        screen.getByText('Back to Dashboard')
      })

      const backButton = screen.getByText('Back to Dashboard')
      fireEvent.click(backButton)

      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })
  })

  describe('Department List Display', () => {
    it('should display all departments in grid', async () => {
      const depts = [
        { id: '1', name: 'Sales', isDefault: false, createdAt: new Date().toISOString() },
        { id: '2', name: 'Engineering', isDefault: false, createdAt: new Date().toISOString() }
      ]

      renderWithProviders(<DepartmentManagement />, depts)

      await waitFor(() => {
        expect(screen.getByText('Sales')).toBeInTheDocument()
        expect(screen.getByText('Engineering')).toBeInTheDocument()
      })
    })

    it('should show "Default" badge for default departments', async () => {
      const depts = [
        { id: '1', name: 'Admin', isDefault: true, createdAt: new Date().toISOString() },
        { id: '2', name: 'Custom Dept', isDefault: false, createdAt: new Date().toISOString() }
      ]

      renderWithProviders(<DepartmentManagement />, depts)

      await waitFor(() => {
        expect(screen.getByText('Default')).toBeInTheDocument()
      })
    })

    it('should display user counts for each department', async () => {
      const depts = [
        { id: '1', name: 'Sales', isDefault: false, createdAt: new Date().toISOString() }
      ]
      const users = [
        { id: '1', name: 'User 1', email: 'user1@test.com', department: 'Sales' },
        { id: '2', name: 'User 2', email: 'user2@test.com', department: 'Sales' }
      ]
      localStorage.setItem('users', JSON.stringify(users))

      renderWithProviders(<DepartmentManagement />, depts)

      await waitFor(() => {
        expect(screen.getByText('Users:')).toBeInTheDocument()
        expect(screen.getByText('2')).toBeInTheDocument()
      })
    })
  })

  describe('Create Department', () => {
    it('should show create form when button is clicked', async () => {
      renderWithProviders(<DepartmentManagement />)

      await waitFor(() => {
        screen.getByText('+ Create Department')
      })

      const createButton = screen.getByText('+ Create Department')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Department')).toBeInTheDocument()
        expect(screen.getByPlaceholderText('Enter department name')).toBeInTheDocument()
      })
    })

    it('should create new department successfully', async () => {
      renderWithProviders(<DepartmentManagement />)

      await waitFor(() => {
        screen.getByText('+ Create Department')
      })

      const createButton = screen.getByText('+ Create Department')
      fireEvent.click(createButton)

      await waitFor(() => {
        screen.getByPlaceholderText('Enter department name')
      })

      const input = screen.getByPlaceholderText('Enter department name')
      fireEvent.change(input, { target: { value: 'New Dept' } })

      const submitButton = screen.getByText('Create')
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/created successfully/)).toBeInTheDocument()
        expect(screen.getByText('New Dept')).toBeInTheDocument()
      })
    })

    it('should show error when creating duplicate department', async () => {
      const existingDept = {
        id: '1',
        name: 'Existing Dept',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      // Moved to renderWithProviders: localStorage.setItem('departments', JSON.stringify([existingDept]))

      renderWithProviders(<DepartmentManagement />, [existingDept])

      await waitFor(() => {
        screen.getByText('+ Create Department')
      })

      const createButton = screen.getByText('+ Create Department')
      fireEvent.click(createButton)

      await waitFor(() => {
        screen.getByPlaceholderText('Enter department name')
      })

      const input = screen.getByPlaceholderText('Enter department name')
      fireEvent.change(input, { target: { value: 'Existing Dept' } })

      const submitButton = screen.getByText('Create')
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/already exists/)).toBeInTheDocument()
      })
    })

    it('should cancel create form', async () => {
      renderWithProviders(<DepartmentManagement />)

      await waitFor(() => {
        screen.getByText('+ Create Department')
      })

      const createButton = screen.getByText('+ Create Department')
      fireEvent.click(createButton)

      await waitFor(() => {
        screen.getByText('Cancel')
      })

      const cancelButton = screen.getAllByText('Cancel')[0]
      fireEvent.click(cancelButton)

      await waitFor(() => {
        expect(screen.queryByText('Create New Department')).not.toBeInTheDocument()
      })
    })
  })

  describe('Edit Department', () => {
    it('should show edit buttons for custom departments', async () => {
      const dept = {
        id: '1',
        name: 'Custom Dept',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      // Moved to renderWithProviders: localStorage.setItem('departments', JSON.stringify([dept]))

      renderWithProviders(<DepartmentManagement />, [dept])

      await waitFor(() => {
        expect(screen.getByText('Edit')).toBeInTheDocument()
        expect(screen.getByText('Delete')).toBeInTheDocument()
      })
    })

    it('should not show edit/delete buttons for default departments', async () => {
      const dept = {
        id: '1',
        name: 'Admin',
        isDefault: true,
        createdAt: new Date().toISOString()
      }
      // Moved to renderWithProviders: localStorage.setItem('departments', JSON.stringify([dept]))

      renderWithProviders(<DepartmentManagement />, [dept])

      await waitFor(() => {
        screen.getByText('Admin')
      })

      expect(screen.queryByText('Edit')).not.toBeInTheDocument()
      expect(screen.queryByText('Delete')).not.toBeInTheDocument()
    })

    it('should enter edit mode when edit button is clicked', async () => {
      const dept = {
        id: '1',
        name: 'Custom Dept',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      // Moved to renderWithProviders: localStorage.setItem('departments', JSON.stringify([dept]))

      renderWithProviders(<DepartmentManagement />, [dept])

      await waitFor(() => {
        screen.getByText('Edit')
      })

      const editButton = screen.getByText('Edit')
      fireEvent.click(editButton)

      await waitFor(() => {
        expect(screen.getByText('Save')).toBeInTheDocument()
        expect(screen.getByText('Cancel')).toBeInTheDocument()
        expect(screen.getByDisplayValue('Custom Dept')).toBeInTheDocument()
      })
    })

    it('should update department name successfully', async () => {
      const dept = {
        id: '1',
        name: 'Old Name',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      // Moved to renderWithProviders: localStorage.setItem('departments', JSON.stringify([dept]))

      renderWithProviders(<DepartmentManagement />, [dept])

      await waitFor(() => {
        screen.getByText('Edit')
      })

      const editButton = screen.getByText('Edit')
      fireEvent.click(editButton)

      await waitFor(() => {
        screen.getByDisplayValue('Old Name')
      })

      const input = screen.getByDisplayValue('Old Name')
      fireEvent.change(input, { target: { value: 'New Name' } })

      const saveButton = screen.getByText('Save')
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(screen.getByText(/updated successfully/)).toBeInTheDocument()
        expect(screen.getByText('New Name')).toBeInTheDocument()
      })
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
      // Moved to renderWithProviders: localStorage.setItem('departments', JSON.stringify([dept]))
      localStorage.setItem('users', JSON.stringify([]))

      // Mock window.confirm
      global.confirm = vi.fn(() => true)

      renderWithProviders(<DepartmentManagement />, [dept])

      await waitFor(() => {
        screen.getByText('Delete')
      })

      const deleteButton = screen.getByText('Delete')
      fireEvent.click(deleteButton)

      await waitFor(() => {
        expect(screen.getByText(/deleted successfully/)).toBeInTheDocument()
        expect(screen.queryByText('Empty Dept')).not.toBeInTheDocument()
      })
    })

    it('should disable delete button if department has users', async () => {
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
      // Moved to renderWithProviders: localStorage.setItem('departments', JSON.stringify([dept]))
      localStorage.setItem('users', JSON.stringify([user]))

      renderWithProviders(<DepartmentManagement />, [dept])

      await waitFor(() => {
        const deleteButton = screen.getByText('Delete')
        expect(deleteButton).toBeDisabled()
      })
    })
  })

  describe('User List Expansion', () => {
    it('should show "Show Users" button when department has users', async () => {
      const dept = {
        id: '1',
        name: 'Sales',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      const user = {
        id: '1',
        name: 'Test User',
        email: 'test@example.com',
        role: 'Employee',
        department: 'Sales'
      }
      // Moved to renderWithProviders: localStorage.setItem('departments', JSON.stringify([dept]))
      localStorage.setItem('users', JSON.stringify([user]))

      renderWithProviders(<DepartmentManagement />, [dept])

      await waitFor(() => {
        expect(screen.getByText('Show Users')).toBeInTheDocument()
      })
    })

    it('should expand and show user list', async () => {
      const dept = {
        id: '1',
        name: 'Sales',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      const users = [
        { id: '1', name: 'User 1', email: 'user1@test.com', role: 'Employee', department: 'Sales' },
        { id: '2', name: 'User 2', email: 'user2@test.com', role: 'Manager', department: 'Sales' }
      ]
      // Moved to renderWithProviders: localStorage.setItem('departments', JSON.stringify([dept]))
      localStorage.setItem('users', JSON.stringify(users))

      renderWithProviders(<DepartmentManagement />, [dept])

      await waitFor(() => {
        screen.getByText('Show Users')
      })

      const showButton = screen.getByText('Show Users')
      fireEvent.click(showButton)

      await waitFor(() => {
        expect(screen.getByText('Assigned Users:')).toBeInTheDocument()
        expect(screen.getByText('User 1')).toBeInTheDocument()
        expect(screen.getByText('User 2')).toBeInTheDocument()
        expect(screen.getByText('user1@test.com')).toBeInTheDocument()
        expect(screen.getByText('user2@test.com')).toBeInTheDocument()
      })
    })

    it('should toggle between Show Users and Hide Users', async () => {
      const dept = {
        id: '1',
        name: 'Sales',
        isDefault: false,
        createdAt: new Date().toISOString()
      }
      const user = {
        id: '1',
        name: 'User 1',
        email: 'user1@test.com',
        role: 'Employee',
        department: 'Sales'
      }
      // Moved to renderWithProviders: localStorage.setItem('departments', JSON.stringify([dept]))
      localStorage.setItem('users', JSON.stringify([user]))

      renderWithProviders(<DepartmentManagement />, [dept])

      await waitFor(() => {
        screen.getByText('Show Users')
      })

      // Expand
      let toggleButton = screen.getByText('Show Users')
      fireEvent.click(toggleButton)

      await waitFor(() => {
        expect(screen.getByText('Hide Users')).toBeInTheDocument()
      })

      // Collapse
      toggleButton = screen.getByText('Hide Users')
      fireEvent.click(toggleButton)

      await waitFor(() => {
        expect(screen.getByText('Show Users')).toBeInTheDocument()
        expect(screen.queryByText('Assigned Users:')).not.toBeInTheDocument()
      })
    })
  })
})
