import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import FinanceSettings from '../FinanceSettings'
import { AuthProvider } from '../../context/AuthContext'
import { CurrencyProvider } from '../../context/CurrencyContext'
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
        <CurrencyProvider>
          {component}
        </CurrencyProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('FinanceSettings', () => {
  beforeEach(() => {
    localStorage.clear()
    mockNavigate.mockClear()
  })

  describe('Page Layout', () => {
    it('should render page header with title', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('Finance Settings')).toBeInTheDocument()
        expect(screen.getByText('Configure expense policies, categories, and approval thresholds')).toBeInTheDocument()
      })
    })

    it('should render back to dashboard button', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('Back to Dashboard')).toBeInTheDocument()
      })
    })

    it('should navigate to dashboard when back button is clicked', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        screen.getByText('Back to Dashboard')
      })

      const backButton = screen.getByText('Back to Dashboard')
      fireEvent.click(backButton)

      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })
  })

  describe('Permission Info Card', () => {
    it('should display restricted access warning', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('🔒 Restricted Access')).toBeInTheDocument()
        expect(screen.getByText('Your Role:')).toBeInTheDocument()
      })
    })

    it('should show Finance permission note', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText(/You have permission to modify finance settings/)).toBeInTheDocument()
      })
    })

    it('should show Admin permission note', async () => {
      const admin = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: 'Admin',
        department: 'Admin'
      }

      renderWithRouter(<FinanceSettings />, admin)

      await waitFor(() => {
        expect(screen.getByText(/As Admin, you have full access to all settings/)).toBeInTheDocument()
      })
    })
  })

  describe('Expense Categories Section', () => {
    it('should render expense categories section', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('Expense Categories')).toBeInTheDocument()
        expect(screen.getByText('Enable or disable expense categories for submission')).toBeInTheDocument()
      })
    })

    it('should display all expense categories', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
        expect(screen.getByText('Meals')).toBeInTheDocument()
        expect(screen.getByText('Office Supplies')).toBeInTheDocument()
        expect(screen.getByText('Software')).toBeInTheDocument()
        expect(screen.getByText('Equipment')).toBeInTheDocument()
        expect(screen.getByText('Training')).toBeInTheDocument()
      })
    })

    it('should have toggle switches for each category', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        const toggles = container.querySelectorAll('.toggle-switch')
        expect(toggles.length).toBe(8) // 6 categories + 2 policies
      })
    })

    it('should toggle category active state when clicked', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        const firstToggle = container.querySelector('.toggle-switch input')
        expect(firstToggle).toBeChecked() // Initially active
      })

      const firstToggle = container.querySelector('.toggle-switch input')
      fireEvent.click(firstToggle)

      await waitFor(() => {
        expect(firstToggle).not.toBeChecked()
      })
    })
  })

  describe('Approval Thresholds Section', () => {
    it('should render approval thresholds section', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('Approval Thresholds')).toBeInTheDocument()
        expect(screen.getByText('Set monetary limits for different approval levels')).toBeInTheDocument()
      })
    })

    it('should display threshold inputs', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('Auto-Approve (no approval needed)')).toBeInTheDocument()
        expect(screen.getByText('Manager Approval Required')).toBeInTheDocument()
        expect(screen.getByText('Finance Approval Required')).toBeInTheDocument()
      })
    })

    it('should display default threshold values', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        const inputs = container.querySelectorAll('.threshold-input-group input')
        expect(inputs[0]).toHaveValue(100) // Auto-approve
        expect(inputs[1]).toHaveValue(1000) // Manager
        expect(inputs[2]).toHaveValue(5000) // Finance
      })
    })

    it('should update threshold value when changed', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        screen.getByText('Approval Thresholds')
      })

      const inputs = container.querySelectorAll('.threshold-input-group input')
      fireEvent.change(inputs[0], { target: { value: '200' } })

      await waitFor(() => {
        expect(inputs[0]).toHaveValue(200)
      })
    })

    it('should display threshold summary', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('Current Thresholds:')).toBeInTheDocument()
        expect(screen.getByText(/Auto-approved/)).toBeInTheDocument()
        expect(screen.getByText(/Manager approval/)).toBeInTheDocument()
        expect(screen.getByText(/Finance approval/)).toBeInTheDocument()
      })
    })
  })

  describe('Expense Policies Section', () => {
    it('should render expense policies section', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('Expense Policies')).toBeInTheDocument()
        expect(screen.getByText('Configure general expense submission policies')).toBeInTheDocument()
      })
    })

    it('should display policy options', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('Require Receipt Attachments')).toBeInTheDocument()
        expect(screen.getByText('Allow Advance Payments')).toBeInTheDocument()
        expect(screen.getByText('Maximum Receipt Age (days)')).toBeInTheDocument()
        expect(screen.getByText('Reimbursement Period (days)')).toBeInTheDocument()
      })
    })

    it('should display policy descriptions', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('All expenses must include receipt images')).toBeInTheDocument()
        expect(screen.getByText('Enable employees to request advance payments')).toBeInTheDocument()
      })
    })

    it('should display default policy values', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        const numberInputs = container.querySelectorAll('.policy-number-input')
        expect(numberInputs[0]).toHaveValue(30) // Max receipt age
        expect(numberInputs[1]).toHaveValue(14) // Reimbursement period
      })
    })

    it('should toggle policy when clicked', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        const toggles = container.querySelectorAll('.toggle-switch input')
        // First policy toggle (after categories)
        const requireReceiptsToggle = toggles[6]
        expect(requireReceiptsToggle).toBeChecked()
      })

      const toggles = container.querySelectorAll('.toggle-switch input')
      const requireReceiptsToggle = toggles[6]
      fireEvent.click(requireReceiptsToggle)

      await waitFor(() => {
        expect(requireReceiptsToggle).not.toBeChecked()
      })
    })

    it('should update policy number value when changed', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        screen.getByText('Expense Policies')
      })

      const numberInputs = container.querySelectorAll('.policy-number-input')
      fireEvent.change(numberInputs[0], { target: { value: '45' } })

      await waitFor(() => {
        expect(numberInputs[0]).toHaveValue(45)
      })
    })
  })

  describe('Settings Actions', () => {
    it('should render save and reset buttons', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        const saveButtons = screen.getAllByText('Save Settings')
        const resetButtons = screen.getAllByText('Reset to Defaults')

        expect(saveButtons.length).toBeGreaterThan(0)
        expect(resetButtons.length).toBeGreaterThan(0)
      })
    })

    it('should show success message when saving settings', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        screen.getAllByText('Save Settings')
      })

      const saveButton = screen.getAllByText('Save Settings')[0]
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(screen.getByText('Settings saved successfully!')).toBeInTheDocument()
      })
    })

    it('should show success message when resetting settings', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        screen.getAllByText('Reset to Defaults')
      })

      const resetButton = screen.getAllByText('Reset to Defaults')[0]
      fireEvent.click(resetButton)

      await waitFor(() => {
        expect(screen.getByText('Settings reset to defaults!')).toBeInTheDocument()
      })
    })

    it('should reset values when reset button is clicked', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        screen.getAllByText('Reset to Defaults')
      })

      // Change a value
      const thresholdInputs = container.querySelectorAll('.threshold-input-group input')
      fireEvent.change(thresholdInputs[0], { target: { value: '200' } })

      await waitFor(() => {
        expect(thresholdInputs[0]).toHaveValue(200)
      })

      // Reset
      const resetButton = screen.getAllByText('Reset to Defaults')[0]
      fireEvent.click(resetButton)

      await waitFor(() => {
        expect(thresholdInputs[0]).toHaveValue(100) // Back to default
      })
    })
  })

  describe('Visual Elements', () => {
    it('should render all section headers', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(screen.getByText('Expense Categories')).toBeInTheDocument()
        expect(screen.getByText('Approval Thresholds')).toBeInTheDocument()
        expect(screen.getByText('Expense Policies')).toBeInTheDocument()
      })
    })

    it('should apply correct CSS classes', async () => {
      const finance = {
        id: '1',
        name: 'Finance User',
        email: 'finance@test.com',
        role: 'Finance',
        department: 'Finance'
      }

      const { container } = renderWithRouter(<FinanceSettings />, finance)

      await waitFor(() => {
        expect(container.querySelector('.finance-settings')).toBeInTheDocument()
        expect(container.querySelector('.settings-container')).toBeInTheDocument()
        expect(container.querySelector('.settings-section')).toBeInTheDocument()
      })
    })
  })
})
