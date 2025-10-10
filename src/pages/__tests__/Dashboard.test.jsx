import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Dashboard from '../Dashboard'
import { AuthProvider } from '../../context/AuthContext'
import { ROLES, DEPARTMENTS } from '../../utils/constants'
import React from 'react'

const mockNavigate = vi.fn()

// Mock react-router-dom
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    Link: ({ to, children, className }) => <a href={to} className={className}>{children}</a>
  }
})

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

describe('Dashboard', () => {
  beforeEach(() => {
    localStorage.clear()
    mockNavigate.mockClear()
  })

  describe('Header and User Info', () => {
    it('should display dashboard title', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        expect(screen.getByText('Expense & Invoice Manager')).toBeInTheDocument()
      })
    })

    it('should display user name with welcome message', async () => {
      const adminUser = {
        id: '1',
        name: 'John Doe',
        email: 'john@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        expect(screen.getByText(/Welcome, John Doe!/)).toBeInTheDocument()
      })
    })

    it('should display user role badge', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        const roleBadges = screen.getAllByText(ROLES.ADMIN)
        expect(roleBadges.length).toBeGreaterThan(0)
      })
    })

    it('should display user department badge', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        const deptBadges = screen.getAllByText(DEPARTMENTS.ADMIN)
        expect(deptBadges.length).toBeGreaterThan(0)
      })
    })

    it('should have a logout button', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        expect(screen.getByText('Logout')).toBeInTheDocument()
      })
    })

    it('should logout and navigate to login when logout button is clicked', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        screen.getByText('Logout')
      })

      const logoutButton = screen.getByText('Logout')
      fireEvent.click(logoutButton)

      expect(localStorage.getItem('currentUser')).toBeNull()
      expect(mockNavigate).toHaveBeenCalledWith('/login')
    })
  })

  describe('User Profile Section', () => {
    it('should display user email, role, and department', async () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<Dashboard />, employeeUser)

      await waitFor(() => {
        expect(screen.getByText(/Email:/)).toBeInTheDocument()
        expect(screen.getByText(/employee@test.com/)).toBeInTheDocument()
        expect(screen.getByText(/Role:/)).toBeInTheDocument()
        expect(screen.getByText(/Department:/)).toBeInTheDocument()
      })
    })
  })

  describe('Admin Permission Cards', () => {
    it('should show all action cards for Admin', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        expect(screen.getAllByText('Submit Expense').length).toBeGreaterThan(0)
        expect(screen.getByText('Approve Expenses')).toBeInTheDocument()
        expect(screen.getAllByText('View Reports').length).toBeGreaterThan(0)
        expect(screen.getAllByText('Manage Users').length).toBeGreaterThan(0)
      })
    })

    it('should show Manage Users card with link to /users for Admin', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        const manageUsersLinks = screen.getAllByText('Manage Users')
        const cardLink = manageUsersLinks.find(el => el.tagName.toLowerCase() === 'a')
        expect(cardLink).toBeInTheDocument()
        expect(cardLink).toHaveAttribute('href', '/users')
      })
    })
  })

  describe('Employee Permission Cards', () => {
    it('should show only Submit Expense card for Employee', async () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<Dashboard />, employeeUser)

      await waitFor(() => {
        expect(screen.getAllByText('Submit Expense').length).toBeGreaterThan(0)
        expect(screen.queryByText('Approve Expenses')).not.toBeInTheDocument()
        expect(screen.queryByText('View Reports')).not.toBeInTheDocument()
        expect(screen.queryByText('Manage Users')).not.toBeInTheDocument()
      })
    })
  })

  describe('Manager Permission Cards', () => {
    it('should show appropriate cards for Manager', async () => {
      const managerUser = {
        id: '3',
        name: 'Manager User',
        email: 'manager@test.com',
        role: ROLES.MANAGER,
        department: DEPARTMENTS.ENGINEERING
      }

      renderWithRouter(<Dashboard />, managerUser)

      await waitFor(() => {
        expect(screen.getAllByText('Submit Expense').length).toBeGreaterThan(0)
        expect(screen.getByText('Approve Expenses')).toBeInTheDocument()
        expect(screen.getAllByText('View Reports').length).toBeGreaterThan(0)
        expect(screen.queryByText('Manage Users')).not.toBeInTheDocument()
      })
    })

    it('should show team-specific approval text for Manager', async () => {
      const managerUser = {
        id: '3',
        name: 'Manager User',
        email: 'manager@test.com',
        role: ROLES.MANAGER,
        department: DEPARTMENTS.ENGINEERING
      }

      renderWithRouter(<Dashboard />, managerUser)

      await waitFor(() => {
        expect(screen.getByText(/Review and approve team expenses/)).toBeInTheDocument()
      })
    })
  })

  describe('Finance Permission Cards', () => {
    it('should show appropriate cards for Finance', async () => {
      const financeUser = {
        id: '4',
        name: 'Finance User',
        email: 'finance@test.com',
        role: ROLES.FINANCE,
        department: DEPARTMENTS.FINANCE
      }

      renderWithRouter(<Dashboard />, financeUser)

      await waitFor(() => {
        // Finance users cannot submit expenses, only approve and view
        expect(screen.queryByText('Submit Expense')).not.toBeInTheDocument()
        expect(screen.getByText('Approve Expenses')).toBeInTheDocument()
        expect(screen.getAllByText('View Reports').length).toBeGreaterThan(0)
        expect(screen.queryByText('Manage Users')).not.toBeInTheDocument()
      })
    })

    it('should show all-expenses approval text for Finance', async () => {
      const financeUser = {
        id: '4',
        name: 'Finance User',
        email: 'finance@test.com',
        role: ROLES.FINANCE,
        department: DEPARTMENTS.FINANCE
      }

      renderWithRouter(<Dashboard />, financeUser)

      await waitFor(() => {
        expect(screen.getByText(/Review and approve all expenses/)).toBeInTheDocument()
      })
    })
  })

  describe('Dashboard Layout', () => {
    it('should display "Available Actions" heading', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        expect(screen.getByText('Available Actions')).toBeInTheDocument()
      })
    })

    it('should display "Dashboard" heading', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        expect(screen.getByText('Dashboard')).toBeInTheDocument()
      })
    })
  })

  describe('Role-Specific Action Card Descriptions', () => {
    it('should display correct descriptions for Admin action cards', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        expect(screen.getByText('Create and submit expense reports')).toBeInTheDocument()
        expect(screen.getByText(/Review and approve all expenses/)).toBeInTheDocument()
        expect(screen.getByText('Access expense reports and analytics')).toBeInTheDocument()
        expect(screen.getByText('Manage user roles and departments')).toBeInTheDocument()
      })
    })

    it('should display correct button texts on action cards', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        expect(screen.getAllByText('Submit Expense').length).toBeGreaterThan(0)
        expect(screen.getByText('View Pending')).toBeInTheDocument()
        expect(screen.getAllByText('View Reports').length).toBeGreaterThan(0)
        expect(screen.getAllByText('Manage Users').length).toBeGreaterThan(0)
      })
    })
  })

  describe('Approve Expenses Action Card - Permission Enforcement', () => {
    it('should show Approve Expenses card with link for Manager', async () => {
      const managerUser = {
        id: '3',
        name: 'Manager User',
        email: 'manager@test.com',
        role: ROLES.MANAGER,
        department: DEPARTMENTS.ENGINEERING
      }

      renderWithRouter(<Dashboard />, managerUser)

      await waitFor(() => {
        const approveLink = screen.getByText('View Pending')
        expect(approveLink).toBeInTheDocument()
        expect(approveLink).toHaveAttribute('href', '/approve-expenses')
      })
    })

    it('should show Approve Expenses card with link for Finance', async () => {
      const financeUser = {
        id: '4',
        name: 'Finance User',
        email: 'finance@test.com',
        role: ROLES.FINANCE,
        department: DEPARTMENTS.FINANCE
      }

      renderWithRouter(<Dashboard />, financeUser)

      await waitFor(() => {
        const approveLink = screen.getByText('View Pending')
        expect(approveLink).toBeInTheDocument()
        expect(approveLink).toHaveAttribute('href', '/approve-expenses')
      })
    })

    it('should show Approve Expenses card with link for Admin', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        const approveLink = screen.getByText('View Pending')
        expect(approveLink).toBeInTheDocument()
        expect(approveLink).toHaveAttribute('href', '/approve-expenses')
      })
    })

    it('should NOT show Approve Expenses card for Employee', async () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<Dashboard />, employeeUser)

      await waitFor(() => {
        expect(screen.queryByText('Approve Expenses')).not.toBeInTheDocument()
        expect(screen.queryByText('View Pending')).not.toBeInTheDocument()
      })
    })
  })

  describe('Finance Settings Action Card - Permission Enforcement', () => {
    it('should show Finance Settings card for Finance role', async () => {
      const financeUser = {
        id: '4',
        name: 'Finance User',
        email: 'finance@test.com',
        role: ROLES.FINANCE,
        department: DEPARTMENTS.FINANCE
      }

      renderWithRouter(<Dashboard />, financeUser)

      await waitFor(() => {
        expect(screen.getByText('Finance Settings')).toBeInTheDocument()
        expect(screen.getByText('Configure expense policies and thresholds')).toBeInTheDocument()
      })
    })

    it('should show Finance Settings card with link for Finance', async () => {
      const financeUser = {
        id: '4',
        name: 'Finance User',
        email: 'finance@test.com',
        role: ROLES.FINANCE,
        department: DEPARTMENTS.FINANCE
      }

      renderWithRouter(<Dashboard />, financeUser)

      await waitFor(() => {
        const settingsLink = screen.getByText('Manage Settings')
        expect(settingsLink).toBeInTheDocument()
        expect(settingsLink).toHaveAttribute('href', '/finance-settings')
      })
    })

    it('should show Finance Settings card for Admin', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        expect(screen.getByText('Finance Settings')).toBeInTheDocument()
        const settingsLink = screen.getByText('Manage Settings')
        expect(settingsLink).toHaveAttribute('href', '/finance-settings')
      })
    })

    it('should NOT show Finance Settings card for Employee', async () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<Dashboard />, employeeUser)

      await waitFor(() => {
        expect(screen.queryByText('Finance Settings')).not.toBeInTheDocument()
        expect(screen.queryByText('Configure expense policies and thresholds')).not.toBeInTheDocument()
      })
    })

    it('should NOT show Finance Settings card for Manager', async () => {
      const managerUser = {
        id: '3',
        name: 'Manager User',
        email: 'manager@test.com',
        role: ROLES.MANAGER,
        department: DEPARTMENTS.ENGINEERING
      }

      renderWithRouter(<Dashboard />, managerUser)

      await waitFor(() => {
        expect(screen.queryByText('Finance Settings')).not.toBeInTheDocument()
        expect(screen.queryByText('Configure expense policies and thresholds')).not.toBeInTheDocument()
      })
    })
  })

  describe('My Team Action Card - Permission Enforcement', () => {
    it('should show My Team card for Manager', async () => {
      const managerUser = {
        id: '3',
        name: 'Manager User',
        email: 'manager@test.com',
        role: ROLES.MANAGER,
        department: DEPARTMENTS.ENGINEERING
      }

      renderWithRouter(<Dashboard />, managerUser)

      await waitFor(() => {
        expect(screen.getByText('My Team')).toBeInTheDocument()
        expect(screen.getByText('View employees in your department')).toBeInTheDocument()
      })
    })

    it('should show My Team card for Admin', async () => {
      const adminUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }

      renderWithRouter(<Dashboard />, adminUser)

      await waitFor(() => {
        expect(screen.getByText('My Team')).toBeInTheDocument()
      })
    })

    it('should NOT show My Team card for Employee', async () => {
      const employeeUser = {
        id: '2',
        name: 'Employee User',
        email: 'employee@test.com',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.SALES
      }

      renderWithRouter(<Dashboard />, employeeUser)

      await waitFor(() => {
        expect(screen.queryByText('My Team')).not.toBeInTheDocument()
      })
    })

    it('should NOT show My Team card for Finance', async () => {
      const financeUser = {
        id: '4',
        name: 'Finance User',
        email: 'finance@test.com',
        role: ROLES.FINANCE,
        department: DEPARTMENTS.FINANCE
      }

      renderWithRouter(<Dashboard />, financeUser)

      await waitFor(() => {
        expect(screen.queryByText('My Team')).not.toBeInTheDocument()
      })
    })
  })
})
