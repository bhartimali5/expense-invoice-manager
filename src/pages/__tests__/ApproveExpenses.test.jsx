import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import ApproveExpenses from '../ApproveExpenses'
import { AuthProvider } from '../../context/AuthContext'
import { ExpenseSubmissionProvider } from '../../context/ExpenseSubmissionContext'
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
      <AuthProvider>
        <ExpenseSubmissionProvider>
          {component}
        </ExpenseSubmissionProvider>
      </AuthProvider>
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
    it('should show empty state when no expenses exist', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        // Should show empty state since no expenses have been submitted
        expect(screen.getByText('No Pending Expenses')).toBeInTheDocument()
      })
    })

    it('should show empty state for Finance when no expenses', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        // Should show empty state
        expect(screen.getByText('No Pending Expenses')).toBeInTheDocument()
      })
    })

    it('should show empty state for Admin when no expenses', async () => {
      const admin = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: 'Admin',
        department: 'Admin'
      }

      renderWithRouter(<ApproveExpenses />, admin)

      await waitFor(() => {
        // Should show empty state
        expect(screen.getByText('No Pending Expenses')).toBeInTheDocument()
      })
    })
  })

  describe('Expense Display', () => {
    it('should show empty state when no expenses to display', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<ApproveExpenses />, finance)

      await waitFor(() => {
        expect(screen.getByText('No Pending Expenses')).toBeInTheDocument()
        expect(screen.queryByText('Pending Approvals')).not.toBeInTheDocument()
      })
    })
  })

  describe('Statistics Summary', () => {
    it('should not display statistics when no expenses', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        // Statistics should not be displayed when empty
        expect(screen.queryByText('Pending Expenses')).not.toBeInTheDocument()
        expect(screen.queryByText('Total Amount')).not.toBeInTheDocument()
      })
    })
  })

  describe('Approval Actions', () => {
    it('should not have approve buttons when no expenses', async () => {
      const manager = {
        id: '1',
        name: 'Manager',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<ApproveExpenses />, manager)

      await waitFor(() => {
        expect(screen.queryByText('Approve')).not.toBeInTheDocument()
        expect(screen.queryByText('Reject')).not.toBeInTheDocument()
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
