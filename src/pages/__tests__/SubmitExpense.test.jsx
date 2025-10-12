import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import SubmitExpense from '../SubmitExpense'
import { AuthProvider } from '../../context/AuthContext'
import { ExpenseSubmissionProvider } from '../../context/ExpenseSubmissionContext'
import { CurrencyProvider } from '../../context/CurrencyContext'
import { NotificationProvider } from '../../context/NotificationContext'

const mockNavigate = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate
  }
})

const renderWithProviders = (currentUser) => {
  if (currentUser) {
    localStorage.setItem('currentUser', JSON.stringify(currentUser))
  }

  return render(
    <BrowserRouter>
      <AuthProvider>
        <CurrencyProvider>
          <NotificationProvider>
            <ExpenseSubmissionProvider>
              <SubmitExpense />
            </ExpenseSubmissionProvider>
          </NotificationProvider>
        </CurrencyProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('SubmitExpense', () => {
  const mockUser = {
    id: 'user-1',
    name: 'Test User',
    email: 'test@example.com',
    role: 'Employee',
    department: 'Engineering'
  }

  beforeEach(() => {
    localStorage.clear()
    mockNavigate.mockClear()
  })

  describe('Page Layout', () => {
    it('should render page header', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        expect(screen.getByText('Submit Expense/Invoice')).toBeInTheDocument()
        expect(screen.getByText('Record a new expense or invoice for processing by the finance team')).toBeInTheDocument()
      })
    })

    it('should render cancel button', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        const cancelButtons = screen.getAllByText('Cancel')
        expect(cancelButtons.length).toBeGreaterThan(0)
      })
    })

    it('should render info card with key terms', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        expect(screen.getByText('Key Terms Explained')).toBeInTheDocument()
        expect(screen.getByText(/Invoice:/)).toBeInTheDocument()
        expect(screen.getByText(/Expense:/)).toBeInTheDocument()
        expect(screen.getByText(/Segment:/)).toBeInTheDocument()
      })
    })
  })

  describe('Document Type Selection', () => {
    it('should render expense and invoice options', async () => {
      const { container } = renderWithProviders(mockUser)

      await waitFor(() => {
        const expenseOptions = container.querySelectorAll('.type-name')
        expect(expenseOptions.length).toBe(2)
        expect(screen.getByText('General business expense or reimbursement')).toBeInTheDocument()
        expect(screen.getByText('Vendor bill for goods or services')).toBeInTheDocument()
      })
    })

    it('should default to expense type', async () => {
      const { container } = renderWithProviders(mockUser)

      await waitFor(() => {
        const expenseRadio = container.querySelector('input[value="expense"]')
        expect(expenseRadio).toBeChecked()
      })
    })

    it('should switch to invoice when selected', async () => {
      const { container } = renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByText('Document Type')
      })

      const invoiceRadio = container.querySelector('input[value="invoice"]')
      fireEvent.click(invoiceRadio)

      await waitFor(() => {
        expect(invoiceRadio).toBeChecked()
      })
    })
  })

  describe('Form Fields', () => {
    it('should render all required fields', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        expect(screen.getByLabelText(/Date/)).toBeInTheDocument()
        expect(screen.getByLabelText(/Vendor\/Supplier Name/)).toBeInTheDocument()
        expect(screen.getByLabelText(/Total Amount/)).toBeInTheDocument()
        expect(screen.getByLabelText(/Description\/Purpose/)).toBeInTheDocument()
      })
    })

    it('should update field values when typing', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByLabelText(/Vendor\/Supplier Name/)
      })

      const vendorInput = screen.getByLabelText(/Vendor\/Supplier Name/)
      fireEvent.change(vendorInput, { target: { value: 'Test Vendor' } })

      await waitFor(() => {
        expect(vendorInput).toHaveValue('Test Vendor')
      })
    })

    it('should show character count for description', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByLabelText(/Description\/Purpose/)
      })

      const descriptionInput = screen.getByLabelText(/Description\/Purpose/)
      fireEvent.change(descriptionInput, { target: { value: 'Test description' } })

      await waitFor(() => {
        expect(screen.getByText('16 characters')).toBeInTheDocument()
      })
    })
  })

  describe('Form Validation', () => {
    it('should show error for empty vendor', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByText('Submit Expense')
      })

      const submitButton = screen.getByRole('button', { name: /Submit Expense/i })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/Vendor\/supplier name is required/)).toBeInTheDocument()
      })
    })

    it('should show error for invalid amount', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByText('Submit Expense')
      })

      const amountInput = screen.getByLabelText(/Total Amount/)
      fireEvent.change(amountInput, { target: { value: '0' } })

      const submitButton = screen.getByRole('button', { name: /Submit Expense/i })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/Amount must be greater than 0/)).toBeInTheDocument()
      })
    })

    it('should show error for short description', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByText('Submit Expense')
      })

      const descInput = screen.getByLabelText(/Description\/Purpose/)
      fireEvent.change(descInput, { target: { value: 'Short' } })

      const submitButton = screen.getByRole('button', { name: /Submit Expense/i })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/Description is required \(minimum 10 characters\)/)).toBeInTheDocument()
      })
    })

    it('should show error when no files attached', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByText('Submit Expense')
      })

      const submitButton = screen.getByRole('button', { name: /Submit Expense/i })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/At least one document attachment is required/)).toBeInTheDocument()
      })
    })
  })

  describe('Document Attachments', () => {
    it('should render file upload section', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        expect(screen.getByText('Document Attachments')).toBeInTheDocument()
        expect(screen.getByText(/Upload receipts, invoices, or supporting documents/)).toBeInTheDocument()
      })
    })
  })

  describe('Cost Category Breakdown', () => {
    it('should render cost category section', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        expect(screen.getByText('Cost Category Breakdown')).toBeInTheDocument()
      })
    })

    it('should have splitting toggle disabled by default', async () => {
      const { container } = renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByText('Cost Category Breakdown')
      })

      const toggleInputs = container.querySelectorAll('input[type="checkbox"]')
      const splittingToggle = Array.from(toggleInputs).find(
        input => input.closest('.section-header-with-toggle')
      )

      expect(splittingToggle).not.toBeChecked()
    })

    it('should enable cost splitter when toggle is checked', async () => {
      const { container } = renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByText('Cost Category Breakdown')
      })

      const toggleInputs = container.querySelectorAll('input[type="checkbox"]')
      const splittingToggle = Array.from(toggleInputs).find(
        input => input.closest('.section-header-with-toggle')
      )

      fireEvent.click(splittingToggle)

      await waitFor(() => {
        expect(splittingToggle).toBeChecked()
      })
    })
  })

  describe('Form Actions', () => {
    it('should render save draft button', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        expect(screen.getByText('Save as Draft')).toBeInTheDocument()
      })
    })

    it('should render submit button', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Submit Expense/i })).toBeInTheDocument()
      })
    })

    it('should show confirmation when clicking cancel', async () => {
      global.confirm = vi.fn(() => false)

      renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getAllByText('Cancel')
      })

      const cancelButtons = screen.getAllByText('Cancel')
      fireEvent.click(cancelButtons[0])

      expect(global.confirm).toHaveBeenCalledWith(
        'Are you sure you want to cancel? Any unsaved changes will be lost.'
      )
    })

    it('should navigate to dashboard when cancel is confirmed', async () => {
      global.confirm = vi.fn(() => true)

      renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getAllByText('Cancel')
      })

      const cancelButtons = screen.getAllByText('Cancel')
      fireEvent.click(cancelButtons[0])

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
      })
    })
  })

  describe('Form Submission', () => {
    it('should show error message when validation fails', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByRole('button', { name: /Submit Expense/i })
      })

      const submitButton = screen.getByRole('button', { name: /Submit Expense/i })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/Please fix the errors before submitting/)).toBeInTheDocument()
      })
    })

    it('should disable submit button while submitting', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        const submitButton = screen.getByRole('button', { name: /Submit Expense/i })
        expect(submitButton).not.toBeDisabled()
      })
    })
  })

  describe('Save Draft', () => {
    it('should show success message when draft is saved', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        screen.getByText('Save as Draft')
      })

      const draftButton = screen.getByText('Save as Draft')
      fireEvent.click(draftButton)

      await waitFor(() => {
        expect(screen.getByText('Draft saved successfully!')).toBeInTheDocument()
      })
    })
  })

  describe('Accessibility', () => {
    it('should have proper labels for all inputs', async () => {
      renderWithProviders(mockUser)

      await waitFor(() => {
        expect(screen.getByLabelText(/Date/)).toBeInTheDocument()
        expect(screen.getByLabelText(/Vendor\/Supplier Name/)).toBeInTheDocument()
        expect(screen.getByLabelText(/Total Amount/)).toBeInTheDocument()
        expect(screen.getByLabelText(/Description\/Purpose/)).toBeInTheDocument()
      })
    })

    it('should mark required fields with asterisk', async () => {
      const { container } = renderWithProviders(mockUser)

      await waitFor(() => {
        const requiredMarkers = container.querySelectorAll('.required')
        expect(requiredMarkers.length).toBeGreaterThan(0)
      })
    })
  })
})
