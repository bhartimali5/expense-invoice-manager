import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import SubmitExpense from '../SubmitExpense'
import { AuthProvider } from '../../context/AuthContext'
import { ExpenseSubmissionProvider } from '../../context/ExpenseSubmissionContext'
import { CurrencyProvider } from '../../context/CurrencyContext'
import '@testing-library/jest-dom'

// Mock navigate
const mockNavigate = jest.fn()
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate
}))

// Mock file reader
global.FileReader = class FileReader {
  readAsDataURL() {
    this.onload({ target: { result: 'data:image/png;base64,mock' } })
  }
}

const renderSubmitExpense = (currentUser = null) => {
  if (currentUser) {
    localStorage.setItem('currentUser', JSON.stringify(currentUser))
  }

  return render(
    <BrowserRouter>
      <AuthProvider>
        <CurrencyProvider>
          <ExpenseSubmissionProvider>
            <SubmitExpense />
          </ExpenseSubmissionProvider>
        </CurrencyProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('SubmitExpense - Multi-Currency Support', () => {
  const mockEmployee = {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    role: 'Employee',
    department: 'Engineering'
  }

  beforeEach(() => {
    localStorage.clear()
    mockNavigate.mockClear()
  })

  describe('Currency Selection', () => {
    it('should display currency selection dropdown', () => {
      renderSubmitExpense(mockEmployee)

      const currencySelect = screen.getByLabelText(/Currency/i)
      expect(currencySelect).toBeInTheDocument()
    })

    it('should default to USD', () => {
      renderSubmitExpense(mockEmployee)

      const currencySelect = screen.getByLabelText(/Currency/i)
      expect(currencySelect.value).toBe('USD')
    })

    it('should show all supported currencies in dropdown', () => {
      renderSubmitExpense(mockEmployee)

      const currencySelect = screen.getByLabelText(/Currency/i)
      const options = Array.from(currencySelect.options).map(opt => opt.value)

      expect(options).toContain('USD')
      expect(options).toContain('EUR')
      expect(options).toContain('GBP')
      expect(options).toContain('JPY')
      expect(options).toContain('CAD')
      expect(options).toContain('INR')
    })

    it('should update currency when selection changes', () => {
      renderSubmitExpense(mockEmployee)

      const currencySelect = screen.getByLabelText(/Currency/i)
      fireEvent.change(currencySelect, { target: { value: 'EUR' } })

      expect(currencySelect.value).toBe('EUR')
    })
  })

  describe('Currency Information Display', () => {
    it('should display currency explanation in info card', () => {
      renderSubmitExpense(mockEmployee)

      expect(screen.getByText(/Currency:/i)).toBeInTheDocument()
      expect(screen.getByText(/Select the currency you used for the expense/i)).toBeInTheDocument()
    })
  })

  describe('Currency Conversion Preview', () => {
    it('should show conversion preview when foreign currency is selected', () => {
      renderSubmitExpense(mockEmployee)

      const currencySelect = screen.getByLabelText(/Currency/i)
      fireEvent.change(currencySelect, { target: { value: 'EUR' } })

      const amountInput = screen.getByLabelText(/Total Amount \(€\)/i)
      fireEvent.change(amountInput, { target: { value: '100' } })

      // Should show conversion preview
      waitFor(() => {
        expect(screen.getByText(/≈/)).toBeInTheDocument()
        expect(screen.getByText(/USD/)).toBeInTheDocument()
        expect(screen.getByText(/Rate:/i)).toBeInTheDocument()
      })
    })

    it('should not show conversion preview for USD', () => {
      renderSubmitExpense(mockEmployee)

      const amountInput = screen.getByLabelText(/Total Amount \(\$\)/i)
      fireEvent.change(amountInput, { target: { value: '100' } })

      // Should not show conversion preview
      expect(screen.queryByText(/≈/)).not.toBeInTheDocument()
      expect(screen.queryByText(/Rate:/i)).not.toBeInTheDocument()
    })

    it('should update conversion preview when amount changes', async () => {
      renderSubmitExpense(mockEmployee)

      const currencySelect = screen.getByLabelText(/Currency/i)
      fireEvent.change(currencySelect, { target: { value: 'GBP' } })

      const amountInput = screen.getByLabelText(/Total Amount \(£\)/i)
      fireEvent.change(amountInput, { target: { value: '100' } })

      await waitFor(() => {
        expect(screen.getByText(/≈/)).toBeInTheDocument()
      })

      // Change amount
      fireEvent.change(amountInput, { target: { value: '200' } })

      // Preview should update
      await waitFor(() => {
        const preview = screen.getByText(/≈/).parentElement
        expect(preview).toBeInTheDocument()
      })
    })

    it('should update currency symbol in amount label when currency changes', () => {
      renderSubmitExpense(mockEmployee)

      // Initially USD
      expect(screen.getByLabelText(/Total Amount \(\$\)/i)).toBeInTheDocument()

      // Change to EUR
      const currencySelect = screen.getByLabelText(/Currency/i)
      fireEvent.change(currencySelect, { target: { value: 'EUR' } })

      expect(screen.getByLabelText(/Total Amount \(€\)/i)).toBeInTheDocument()

      // Change to GBP
      fireEvent.change(currencySelect, { target: { value: 'GBP' } })

      expect(screen.getByLabelText(/Total Amount \(£\)/i)).toBeInTheDocument()
    })
  })

  describe('Expense Submission with Foreign Currency', () => {
    it('should submit expense with foreign currency data', async () => {
      renderSubmitExpense(mockEmployee)

      // Fill form with EUR expense
      fireEvent.change(screen.getByLabelText(/Date/i), {
        target: { value: '2025-01-15' }
      })

      fireEvent.change(screen.getByLabelText(/Vendor\/Supplier Name/i), {
        target: { value: 'European Vendor Ltd' }
      })

      const currencySelect = screen.getByLabelText(/Currency/i)
      fireEvent.change(currencySelect, { target: { value: 'EUR' } })

      fireEvent.change(screen.getByLabelText(/Total Amount \(€\)/i), {
        target: { value: '100' }
      })

      fireEvent.change(screen.getByLabelText(/Description\/Purpose/i), {
        target: { value: 'Conference registration fee in Europe' }
      })

      // Add file
      const file = new File(['dummy'], 'receipt.pdf', { type: 'application/pdf' })
      const fileInput = screen.getByLabelText(/Upload receipts/i, { exact: false })
      fireEvent.change(fileInput, { target: { files: [file] } })

      await waitFor(() => {
        expect(screen.getByText('receipt.pdf')).toBeInTheDocument()
      })

      // Submit
      const submitButton = screen.getByRole('button', { name: /Submit Expense/i })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/Expense submitted successfully!/i)).toBeInTheDocument()
      })

      // Verify expense was stored with currency data
      const expenses = JSON.parse(localStorage.getItem('expenses') || '[]')
      const submittedExpense = expenses[expenses.length - 1]

      expect(submittedExpense.originalCurrency).toBe('EUR')
      expect(submittedExpense.originalAmount).toBe(100)
      expect(submittedExpense.baseCurrency).toBe('USD')
      expect(submittedExpense.baseAmount).toBeGreaterThan(0)
      expect(submittedExpense.exchangeRate).toBeGreaterThan(0)
      expect(submittedExpense.conversionDate).toBeDefined()
    })

    it('should submit expense with USD without conversion', async () => {
      renderSubmitExpense(mockEmployee)

      // Fill form with USD expense
      fireEvent.change(screen.getByLabelText(/Date/i), {
        target: { value: '2025-01-15' }
      })

      fireEvent.change(screen.getByLabelText(/Vendor\/Supplier Name/i), {
        target: { value: 'US Vendor Inc' }
      })

      fireEvent.change(screen.getByLabelText(/Total Amount \(\$\)/i), {
        target: { value: '100' }
      })

      fireEvent.change(screen.getByLabelText(/Description\/Purpose/i), {
        target: { value: 'Office supplies from local vendor' }
      })

      // Add file
      const file = new File(['dummy'], 'receipt.pdf', { type: 'application/pdf' })
      const fileInput = screen.getByLabelText(/Upload receipts/i, { exact: false })
      fireEvent.change(fileInput, { target: { files: [file] } })

      await waitFor(() => {
        expect(screen.getByText('receipt.pdf')).toBeInTheDocument()
      })

      // Submit
      const submitButton = screen.getByRole('button', { name: /Submit Expense/i })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/Expense submitted successfully!/i)).toBeInTheDocument()
      })

      // Verify expense was stored with USD data
      const expenses = JSON.parse(localStorage.getItem('expenses') || '[]')
      const submittedExpense = expenses[expenses.length - 1]

      expect(submittedExpense.originalCurrency).toBe('USD')
      expect(submittedExpense.originalAmount).toBe(100)
      expect(submittedExpense.baseAmount).toBe(100)
      expect(submittedExpense.exchangeRate).toBe(1.0)
    })

    it('should convert cost segments when splitting is enabled', async () => {
      renderSubmitExpense(mockEmployee)

      // Fill basic fields with EUR
      fireEvent.change(screen.getByLabelText(/Date/i), {
        target: { value: '2025-01-15' }
      })

      fireEvent.change(screen.getByLabelText(/Vendor\/Supplier Name/i), {
        target: { value: 'European Vendor' }
      })

      const currencySelect = screen.getByLabelText(/Currency/i)
      fireEvent.change(currencySelect, { target: { value: 'EUR' } })

      fireEvent.change(screen.getByLabelText(/Total Amount \(€\)/i), {
        target: { value: '100' }
      })

      fireEvent.change(screen.getByLabelText(/Description\/Purpose/i), {
        target: { value: 'Mixed expense items' }
      })

      // Add file
      const file = new File(['dummy'], 'receipt.pdf', { type: 'application/pdf' })
      const fileInput = screen.getByLabelText(/Upload receipts/i, { exact: false })
      fireEvent.change(fileInput, { target: { files: [file] } })

      await waitFor(() => {
        expect(screen.getByText('receipt.pdf')).toBeInTheDocument()
      })

      // Enable cost splitting
      const splittingToggle = screen.getByRole('checkbox', { name: /Enabled|Disabled/i })
      fireEvent.click(splittingToggle)

      await waitFor(() => {
        expect(screen.getByText(/Add Category/i)).toBeInTheDocument()
      })

      // Add a cost segment
      const addButton = screen.getByRole('button', { name: /Add Category/i })
      fireEvent.click(addButton)

      // Fill segment details (Travel: 60 EUR)
      const categorySelects = screen.getAllByRole('combobox')
      const categorySelect = categorySelects.find(select =>
        Array.from(select.options).some(opt => opt.text === 'Travel')
      )

      if (categorySelect) {
        fireEvent.change(categorySelect, { target: { value: 'travel' } })
      }

      const amountInputs = screen.getAllByPlaceholderText('0.00')
      fireEvent.change(amountInputs[0], { target: { value: '60' } })

      // Add another segment (Meals: 40 EUR)
      fireEvent.click(addButton)

      await waitFor(() => {
        const categorySelects = screen.getAllByRole('combobox')
        expect(categorySelects.length).toBeGreaterThan(1)
      })

      const amountInputsAfter = screen.getAllByPlaceholderText('0.00')
      fireEvent.change(amountInputsAfter[1], { target: { value: '40' } })

      // Submit
      const submitButton = screen.getByRole('button', { name: /Submit Expense/i })
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/Expense submitted successfully!/i)).toBeInTheDocument()
      })

      // Verify segments have currency conversion
      const expenses = JSON.parse(localStorage.getItem('expenses') || '[]')
      const submittedExpense = expenses[expenses.length - 1]

      expect(submittedExpense.costSegments).toBeDefined()
      submittedExpense.costSegments.forEach(segment => {
        expect(segment.originalAmount).toBeDefined()
        expect(segment.baseAmount).toBeDefined()
        expect(segment.baseAmount).toBeGreaterThan(0)
      })
    })
  })
})
