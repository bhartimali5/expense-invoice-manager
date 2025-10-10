import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import MyTeam from '../MyTeam'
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
  // Set up current user and users in localStorage
  if (currentUser) {
    localStorage.setItem('currentUser', JSON.stringify(currentUser))
  }

  return render(
    <BrowserRouter>
      <AuthProvider>{component}</AuthProvider>
    </BrowserRouter>
  )
}

describe('MyTeam', () => {
  beforeEach(() => {
    localStorage.clear()
    mockNavigate.mockClear()
  })

  describe('Page Layout', () => {
    it('should render page header with department name', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        expect(screen.getByText('My Team')).toBeInTheDocument()
        expect(screen.getByText(/Employees in/)).toBeInTheDocument()
        expect(screen.getByText('Engineering')).toBeInTheDocument()
      })
    })

    it('should render back to dashboard button', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        expect(screen.getByText('Back to Dashboard')).toBeInTheDocument()
      })
    })

    it('should navigate to dashboard when back button is clicked', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        screen.getByText('Back to Dashboard')
      })

      const backButton = screen.getByText('Back to Dashboard')
      backButton.click()

      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })
  })

  describe('Empty State', () => {
    it('should show empty state when no team members exist', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      localStorage.setItem('users', JSON.stringify([currentUser]))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        expect(screen.getByText('No Team Members')).toBeInTheDocument()
        expect(
          screen.getByText('There are no other employees in your department yet.')
        ).toBeInTheDocument()
      })
    })

    it('should not show stats or tables when no team members', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      localStorage.setItem('users', JSON.stringify([currentUser]))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        screen.getByText('No Team Members')
      })

      expect(screen.queryByText('Team Members')).not.toBeInTheDocument()
      expect(screen.queryByText('Team Directory')).not.toBeInTheDocument()
    })
  })

  describe('Team Members Display', () => {
    it('should display team members from same department', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice Engineer',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        },
        {
          id: '3',
          name: 'Bob Engineer',
          email: 'bob@test.com',
          role: 'Employee',
          department: 'Engineering'
        },
        {
          id: '4',
          name: 'Charlie Marketing',
          email: 'charlie@test.com',
          role: 'Employee',
          department: 'Marketing'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        // Should show Engineering team members
        expect(screen.getByText('Alice Engineer')).toBeInTheDocument()
        expect(screen.getByText('Bob Engineer')).toBeInTheDocument()
        expect(screen.getByText('alice@test.com')).toBeInTheDocument()
        expect(screen.getByText('bob@test.com')).toBeInTheDocument()

        // Should NOT show members from other departments
        expect(screen.queryByText('Charlie Marketing')).not.toBeInTheDocument()
        expect(screen.queryByText('charlie@test.com')).not.toBeInTheDocument()
      })
    })

    it('should exclude current user from team list', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice Engineer',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        screen.getByText('Alice Engineer')
      })

      // Current user should appear only in header, not in team list
      const managerEmails = screen.queryAllByText('manager@test.com')
      expect(managerEmails).toHaveLength(0)
    })

    it('should display role badges for team members', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice Engineer',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        const roleBadges = screen.getAllByText('Employee')
        expect(roleBadges.length).toBeGreaterThan(0)
      })
    })

    it('should display department badges for team members', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice Engineer',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        const deptBadges = screen.getAllByText('Engineering')
        // Should appear in header and for each team member
        expect(deptBadges.length).toBeGreaterThan(1)
      })
    })
  })

  describe('Team Statistics', () => {
    it('should display correct total team member count', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        },
        {
          id: '3',
          name: 'Bob',
          email: 'bob@test.com',
          role: 'Employee',
          department: 'Engineering'
        },
        {
          id: '4',
          name: 'Charlie',
          email: 'charlie@test.com',
          role: 'Manager',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        const statCards = screen.getAllByText(/Team Member/)
        expect(statCards.length).toBeGreaterThan(0)
        // 3 team members (excluding current user)
        expect(screen.getByText('3')).toBeInTheDocument()
      })
    })

    it('should display correct employee count', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        },
        {
          id: '3',
          name: 'Bob',
          email: 'bob@test.com',
          role: 'Employee',
          department: 'Engineering'
        },
        {
          id: '4',
          name: 'Charlie',
          email: 'charlie@test.com',
          role: 'Manager',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        expect(screen.getByText('Employees')).toBeInTheDocument()
      })

      // Should show 2 employees
      const statValues = screen.getAllByText('2')
      expect(statValues.length).toBeGreaterThan(0)
    })

    it('should display correct manager count', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        },
        {
          id: '3',
          name: 'Bob',
          email: 'bob@test.com',
          role: 'Manager',
          department: 'Engineering'
        },
        {
          id: '4',
          name: 'Charlie',
          email: 'charlie@test.com',
          role: 'Manager',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        expect(screen.getByText('Managers')).toBeInTheDocument()
      })

      // Should show 2 managers (Bob and Charlie, excluding current user)
      const statValues = screen.getAllByText('2')
      expect(statValues.length).toBeGreaterThan(0)
    })

    it('should use singular "Team Member" when count is 1', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        expect(screen.getByText('Team Member')).toBeInTheDocument()
        expect(screen.queryByText('Team Members')).not.toBeInTheDocument()
      })
    })

    it('should use plural "Team Members" when count > 1', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        },
        {
          id: '3',
          name: 'Bob',
          email: 'bob@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        expect(screen.getByText('Team Members')).toBeInTheDocument()
      })
    })
  })

  describe('Card Grid View', () => {
    it('should render team member cards', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice Engineer',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        expect(screen.getByText('Alice Engineer')).toBeInTheDocument()
        expect(screen.getByText('alice@test.com')).toBeInTheDocument()
      })
    })

    it('should display avatar with first letter of name', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice Engineer',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        const avatars = screen.getAllByText('A')
        expect(avatars.length).toBeGreaterThan(0)
      })
    })
  })

  describe('Table Directory View', () => {
    it('should render team directory table', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice Engineer',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        expect(screen.getByText('Team Directory')).toBeInTheDocument()
        expect(screen.getByText('Name')).toBeInTheDocument()
        expect(screen.getByText('Email')).toBeInTheDocument()
        expect(screen.getByText('Role')).toBeInTheDocument()
        expect(screen.getByText('Department')).toBeInTheDocument()
      })
    })

    it('should display all team members in table', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice Engineer',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        },
        {
          id: '3',
          name: 'Bob Developer',
          email: 'bob@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        // Check both members appear in table
        expect(screen.getAllByText('Alice Engineer').length).toBeGreaterThan(0)
        expect(screen.getAllByText('Bob Developer').length).toBeGreaterThan(0)
        expect(screen.getAllByText('alice@test.com').length).toBeGreaterThan(0)
        expect(screen.getAllByText('bob@test.com').length).toBeGreaterThan(0)
      })
    })
  })

  describe('Department Filtering', () => {
    it('should only show users from manager department', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice Engineering',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        },
        {
          id: '3',
          name: 'Bob Marketing',
          email: 'bob@test.com',
          role: 'Employee',
          department: 'Marketing'
        },
        {
          id: '4',
          name: 'Charlie Sales',
          email: 'charlie@test.com',
          role: 'Employee',
          department: 'Sales'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        // Should show Engineering employee
        expect(screen.getByText('Alice Engineering')).toBeInTheDocument()

        // Should NOT show other departments
        expect(screen.queryByText('Bob Marketing')).not.toBeInTheDocument()
        expect(screen.queryByText('Charlie Sales')).not.toBeInTheDocument()
      })
    })

    it('should handle manager with no department', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: null
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        expect(screen.getByText('No Team Members')).toBeInTheDocument()
      })
    })
  })

  describe('Role Badge Styling', () => {
    it('should apply correct CSS class for role badges', async () => {
      const currentUser = {
        id: '1',
        name: 'Manager User',
        email: 'manager@test.com',
        role: 'Manager',
        department: 'Engineering'
      }

      const users = [
        currentUser,
        {
          id: '2',
          name: 'Alice',
          email: 'alice@test.com',
          role: 'Employee',
          department: 'Engineering'
        }
      ]

      localStorage.setItem('users', JSON.stringify(users))

      const { container } = renderWithRouter(<MyTeam />, currentUser)

      await waitFor(() => {
        const roleBadge = container.querySelector('.role-employee')
        expect(roleBadge).toBeInTheDocument()
      })
    })
  })
})
