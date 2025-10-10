import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import ApproveExpenses from '../ApproveExpenses'
import { AuthProvider } from '../../context/AuthContext'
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

const renderWithRouter = (component, currentUser) => {
  if (currentUser) {
    localStorage.setItem('currentUser', JSON.stringify(currentUser))
  }

  return render(
    <BrowserRouter>
      <AuthProvider>{component}</AuthProvider>
    </BrowserRouter>
  )
}

describe('ApproveExpenses', () => {
  beforeEach(() => {
    localStorage.clear()
    mockNavigate.mockClear()
  })

  describe('Page Layout', () => {
    it('should render page header with title', async () => {
      const manager = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.getByText('Approve Expenses')).toBeInTheDocument()
      })
    })

    it('should show Manager subtitle for Manager role', async () => {
      const manager = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.getByText(/Manager: Review and approve expenses for Engineering department/)).toBeInTheDocument()
      })
    })

    it('should show Finance subtitle for Finance role', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        expect(screen.getByText(/Finance: Review and approve expenses across all departments/)).toBeInTheDocument()
      })
    })

    it('should show Admin subtitle for Admin role', async () => {
      const admin = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: 'Admin',
        department: 'Admin'
      }

      renderWithRouter(<ApproveExpenses />, admin)

      await waitFor(() => {
        expect(screen.getByText(/Admin: Review and approve all expenses/)).toBeInTheDocument()
      })
    })

    it('should render back to dashboard button', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.getByText('Back to Dashboard')).toBeInTheDocument()
      })
    })

    it('should navigate to dashboard when back button is clicked', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        screen.getByText('Back to Dashboard')
      })

      const backButton = screen.getByText('Back to Dashboard')
      fireEvent.click(backButton)

      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })
  })

  describe('Permission Information Card', () => {
    it('should display user role in permission info', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.getByText('Permission Information')).toBeInTheDocument()
        expect(screen.getByText('Your Role:')).toBeInTheDocument()
      })
    })

    it('should show Manager department-only access level', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.getByText('Access Level:')).toBeInTheDocument()
        expect(screen.getByText(/Engineering Department Only/)).toBeInTheDocument()
      })
    })

    it('should show Finance all departments access level', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        expect(screen.getByText(/All Departments/)).toBeInTheDocument()
      })
    })

    it('should display Manager permission note', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.getByText(/As a Manager, you can only approve expenses from your department/)).toBeInTheDocument()
      })
    })

    it('should display Finance permission note', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        expect(screen.getByText(/As Finance, you can approve expenses from all departments/)).toBeInTheDocument()
      })
    })
  })

  describe('Expense Filtering', () => {
    it('should show only department expenses for Manager', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        // Should show Engineering expenses
        expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
        expect(screen.getByText('Carol Davis')).toBeInTheDocument()

        // Should NOT show Marketing or Sales expenses
        expect(screen.queryByText('Bob Smith')).not.toBeInTheDocument()
        expect(screen.queryByText('David Lee')).not.toBeInTheDocument()
        expect(screen.queryByText('Emma Wilson')).not.toBeInTheDocument()
      })
    })

    it('should show all expenses for Finance', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        // Should show all expenses from all departments
        expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
        expect(screen.getByText('Bob Smith')).toBeInTheDocument()
        expect(screen.getByText('Carol Davis')).toBeInTheDocument()
        expect(screen.getByText('David Lee')).toBeInTheDocument()
        expect(screen.getByText('Emma Wilson')).toBeInTheDocument()
      })
    })

    it('should show all expenses for Admin', async () => {
      const admin = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: 'Admin',
        department: 'Admin'
      }

      renderWithRouter(<ApproveExpenses />, admin)

      await waitFor(() => {
        // Should show all expenses
        expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
        expect(screen.getByText('Bob Smith')).toBeInTheDocument()
        expect(screen.getByText('Carol Davis')).toBeInTheDocument()
      })
    })
  })

  describe('Expense Display', () => {
    it('should display expense details in table', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        expect(screen.getByText('Pending Approvals')).toBeInTheDocument()
        expect(screen.getByText('Alice Johnson')).toBeInTheDocument()
        expect(screen.getByText('Travel')).toBeInTheDocument()
        expect(screen.getByText('Client meeting in San Francisco')).toBeInTheDocument()
        expect(screen.getByText('$450.00')).toBeInTheDocument()
      })
    })

    it('should display department badges', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        const badges = container.querySelectorAll('.department-badge')
        expect(badges.length).toBeGreaterThan(0)
      })
    })

    it('should display category badges', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        const badges = container.querySelectorAll('.category-badge')
        expect(badges.length).toBeGreaterThan(0)
      })
    })

    it('should display employee avatars', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        const avatars = container.querySelectorAll('.employee-avatar')
        expect(avatars.length).toBeGreaterThan(0)
      })
    })
  })

  describe('Statistics Summary', () => {
    it('should display correct pending expense count for Manager', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.getByText('Pending Expenses')).toBeInTheDocument()
        // Manager sees only Engineering department (2 expenses)
        expect(screen.getByText('2')).toBeInTheDocument()
      })
    })

    it('should display correct total amount for Manager', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.getByText('Total Amount')).toBeInTheDocument()
        // Engineering: $450.00 + $89.99 = $539.99
        expect(screen.getByText('$539.99')).toBeInTheDocument()
      })
    })

    it('should display correct pending expense count for Finance', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        // Finance sees all 5 expenses
        expect(screen.getByText('5')).toBeInTheDocument()
      })
    })
  })

  describe('Approval Actions', () => {
    it('should have approve and reject buttons for each expense', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        const approveButtons = screen.getAllByText('Approve')
        const rejectButtons = screen.getAllByText('Reject')

        expect(approveButtons.length).toBeGreaterThan(0)
        expect(rejectButtons.length).toBeGreaterThan(0)
      })
    })

    it('should show success message when approving expense', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        screen.getAllByText('Approve')
      })

      const approveButton = screen.getAllByText('Approve')[0]
      fireEvent.click(approveButton)

      await waitFor(() => {
        expect(screen.getByText('Expense approved successfully!')).toBeInTheDocument()
      })
    })

    it('should show success message when rejecting expense', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        screen.getAllByText('Reject')
      })

      const rejectButton = screen.getAllByText('Reject')[0]
      fireEvent.click(rejectButton)

      await waitFor(() => {
        expect(screen.getByText('Expense rejected successfully!')).toBeInTheDocument()
      })
    })

    it('should remove expense from list after approval', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument() // 2 pending
      })

      const approveButton = screen.getAllByText('Approve')[0]
      fireEvent.click(approveButton)

      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument() // 1 remaining
      })
    })
  })

  describe('Empty State', () => {
    it('should show empty state message when no pending expenses', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Sales' // Department with no mock expenses
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.getByText('No Pending Expenses')).toBeInTheDocument()
        expect(screen.getByText('There are no expenses waiting for your approval at this time.')).toBeInTheDocument()
      })
    })

    it('should not show table when no expenses', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Sales'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.queryByText('Pending Approvals')).not.toBeInTheDocument()
      })
    })
  })
})
