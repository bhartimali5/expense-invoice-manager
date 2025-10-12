import React from 'react'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { BrowserRouter } from 'react-router-dom'
import MyExpenses from '../MyExpenses'
import { useAuth } from '../../hooks/useAuth'
import { useExpenseSubmission } from '../../hooks/useExpenseSubmission'
import { useCurrency } from '../../hooks/useCurrency'

// Mock the hooks
vi.mock('../../hooks/useAuth')
vi.mock('../../hooks/useExpenseSubmission')
vi.mock('../../hooks/useCurrency')
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => vi.fn()
  }
})

const mockExpenses = [
  {
    id: 'exp1',
    submittedBy: 'John Doe',
    submittedById: 'user1',
    submitterEmail: 'john@test.com',
    date: '2025-01-15',
    documentType: 'expense',
    vendor: 'Office Supplies Co',
    totalAmount: 500,
    baseAmount: 500,
    originalAmount: 500,
    originalCurrency: 'USD',
    description: 'Office supplies for the team',
    status: 'approved',
    approvedAt: '2025-01-16T10:00:00.000Z',
    approvedBy: 'Manager',
    approvalHistory: [
      {
        id: 'action1',
        action: 'submitted',
        actionBy: 'John Doe',
        actionById: 'user1',
        timestamp: '2025-01-15T09:00:00.000Z'
      },
      {
        id: 'action2',
        action: 'approved',
        actionBy: 'Manager',
        actionById: 'mgr1',
        actionByRole: 'Manager',
        comment: 'Approved',
        timestamp: '2025-01-16T10:00:00.000Z'
      }
    ],
    attachments: [
      { id: 'file1', name: 'receipt.pdf', size: 102400 }
    ]
  },
  {
    id: 'exp2',
    submittedBy: 'John Doe',
    submittedById: 'user1',
    submitterEmail: 'john@test.com',
    date: '2025-01-20',
    documentType: 'invoice',
    vendor: 'Consulting Services Ltd',
    totalAmount: 2000,
    baseAmount: 2000,
    originalAmount: 1700,
    originalCurrency: 'EUR',
    description: 'Consulting services for Q1 project',
    status: 'pending_manager',
    approvalHistory: [
      {
        id: 'action1',
        action: 'submitted',
        actionBy: 'John Doe',
        actionById: 'user1',
        timestamp: '2025-01-20T14:00:00.000Z'
      }
    ],
    attachments: []
  },
  {
    id: 'exp3',
    submittedBy: 'John Doe',
    submittedById: 'user1',
    submitterEmail: 'john@test.com',
    date: '2025-01-10',
    documentType: 'expense',
    vendor: 'Travel Agency',
    totalAmount: 1500,
    baseAmount: 1500,
    originalAmount: 1500,
    originalCurrency: 'USD',
    description: 'Business travel expenses',
    status: 'rejected',
    approvalHistory: [
      {
        id: 'action1',
        action: 'submitted',
        actionBy: 'John Doe',
        actionById: 'user1',
        timestamp: '2025-01-10T09:00:00.000Z'
      },
      {
        id: 'action2',
        action: 'rejected',
        actionBy: 'Manager',
        actionById: 'mgr1',
        actionByRole: 'Manager',
        comment: 'Missing receipts',
        timestamp: '2025-01-11T10:00:00.000Z'
      }
    ],
    attachments: []
  },
  {
    id: 'exp4',
    submittedBy: 'Jane Smith',
    submittedById: 'user2',
    submitterEmail: 'jane@test.com',
    date: '2025-01-18',
    documentType: 'expense',
    vendor: 'Restaurant',
    totalAmount: 200,
    baseAmount: 200,
    originalAmount: 200,
    originalCurrency: 'USD',
    description: 'Team lunch',
    status: 'approved',
    approvalHistory: [],
    attachments: []
  }
]

describe('MyExpenses', () => {
  const mockUser = {
    id: 'user1',
    name: 'John Doe',
    email: 'john@test.com',
    role: 'Employee',
    department: 'Engineering'
  }

  const mockNavigate = vi.fn()

  beforeEach(() => {
    useAuth.mockReturnValue({ user: mockUser })
    useExpenseSubmission.mockReturnValue({
      getAllExpenses: vi.fn(() => mockExpenses)
    })
    useCurrency.mockReturnValue({
      baseCurrency: 'USD'
    })
    vi.clearAllMocks()
  })

  const renderComponent = () => {
    return render(
      <BrowserRouter>
        <MyExpenses />
      </BrowserRouter>
    )
  }

  describe('Rendering', () => {
    it('should render page header', () => {
      renderComponent()

      expect(screen.getByText('My Expenses')).toBeInTheDocument()
      expect(screen.getByText(/Track your submitted expenses/i)).toBeInTheDocument()
    })

    it('should render submit new expense button', () => {
      renderComponent()

      const submitButton = screen.getByRole('button', { name: /Submit New Expense/i })
      expect(submitButton).toBeInTheDocument()
    })

    it('should render statistics cards', () => {
      renderComponent()

      expect(screen.getByText('Total Submitted')).toBeInTheDocument()
      expect(screen.getByText('Approved')).toBeInTheDocument()
      expect(screen.getByText('Pending')).toBeInTheDocument()
      expect(screen.getByText('Rejected')).toBeInTheDocument()
    })

    it('should display correct statistics for user expenses', () => {
      renderComponent()

      // User1 has 3 expenses total, 1 approved, 1 pending, 1 rejected
      const statCards = screen.getAllByRole('generic').filter(el =>
        el.className && el.className.includes('stat-card')
      )

      expect(screen.getByText('3')).toBeInTheDocument() // Total
      expect(screen.getByText('1')).toBeInTheDocument() // Approved and Pending and Rejected
    })

    it('should render expense table with user expenses only', () => {
      renderComponent()

      // Should show 3 expenses for user1
      expect(screen.getByText('Office Supplies Co')).toBeInTheDocument()
      expect(screen.getByText('Consulting Services Ltd')).toBeInTheDocument()
      expect(screen.getByText('Travel Agency')).toBeInTheDocument()

      // Should NOT show user2's expense
      expect(screen.queryByText('Restaurant')).not.toBeInTheDocument()
    })
  })

  describe('Filtering', () => {
    it('should show all expenses by default', () => {
      renderComponent()

      expect(screen.getByText('Office Supplies Co')).toBeInTheDocument()
      expect(screen.getByText('Consulting Services Ltd')).toBeInTheDocument()
      expect(screen.getByText('Travel Agency')).toBeInTheDocument()
    })

    it('should filter by pending_manager status', () => {
      renderComponent()

      const filterSelect = screen.getByLabelText(/Filter by Status/i)
      fireEvent.change(filterSelect, { target: { value: 'pending_manager' } })

      expect(screen.getByText('Consulting Services Ltd')).toBeInTheDocument()
      expect(screen.queryByText('Office Supplies Co')).not.toBeInTheDocument()
      expect(screen.queryByText('Travel Agency')).not.toBeInTheDocument()
    })

    it('should filter by approved status', () => {
      renderComponent()

      const filterSelect = screen.getByLabelText(/Filter by Status/i)
      fireEvent.change(filterSelect, { target: { value: 'approved' } })

      expect(screen.getByText('Office Supplies Co')).toBeInTheDocument()
      expect(screen.queryByText('Consulting Services Ltd')).not.toBeInTheDocument()
      expect(screen.queryByText('Travel Agency')).not.toBeInTheDocument()
    })

    it('should filter by rejected status', () => {
      renderComponent()

      const filterSelect = screen.getByLabelText(/Filter by Status/i)
      fireEvent.change(filterSelect, { target: { value: 'rejected' } })

      expect(screen.getByText('Travel Agency')).toBeInTheDocument()
      expect(screen.queryByText('Office Supplies Co')).not.toBeInTheDocument()
      expect(screen.queryByText('Consulting Services Ltd')).not.toBeInTheDocument()
    })
  })

  describe('Empty State', () => {
    it('should show empty state when user has no expenses', () => {
      useExpenseSubmission.mockReturnValue({
        getAllExpenses: jest.fn(() => [])
      })

      renderComponent()

      expect(screen.getByText('No Expenses Found')).toBeInTheDocument()
      expect(screen.getByText(/You haven't submitted any expenses yet/i)).toBeInTheDocument()
    })

    it('should show empty state for filtered status with no matches', () => {
      renderComponent()

      const filterSelect = screen.getByLabelText(/Filter by Status/i)
      fireEvent.change(filterSelect, { target: { value: 'draft' } })

      expect(screen.getByText('No Expenses Found')).toBeInTheDocument()
      expect(screen.getByText(/You have no expenses with status: draft/i)).toBeInTheDocument()
    })
  })

  describe('Status Badges', () => {
    it('should display correct status badge for approved expense', () => {
      renderComponent()

      const statusBadges = screen.getAllByText(/Approved/i).filter(el =>
        el.className && el.className.includes('status-badge')
      )
      expect(statusBadges.length).toBeGreaterThan(0)
    })

    it('should display correct status badge for pending expense', () => {
      renderComponent()

      expect(screen.getByText(/Pending Manager/i)).toBeInTheDocument()
    })

    it('should display correct status badge for rejected expense', () => {
      renderComponent()

      expect(screen.getByText(/Rejected/i)).toBeInTheDocument()
    })
  })

  describe('Document Type Badges', () => {
    it('should display expense type badge', () => {
      renderComponent()

      const expenseBadges = screen.getAllByText(/expense/i).filter(el =>
        el.className && el.className.includes('document-type-badge')
      )
      expect(expenseBadges.length).toBeGreaterThan(0)
    })

    it('should display invoice type badge', () => {
      renderComponent()

      const invoiceBadges = screen.getAllByText(/invoice/i).filter(el =>
        el.className && el.className.includes('document-type-badge')
      )
      expect(invoiceBadges.length).toBeGreaterThan(0)
    })
  })

  describe('Currency Display', () => {
    it('should display base amount', () => {
      renderComponent()

      expect(screen.getByText(/\$500\.00/)).toBeInTheDocument()
    })

    it('should display original amount for foreign currency expenses', () => {
      renderComponent()

      // EUR expense should show original amount
      expect(screen.getByText(/€1,700\.00/)).toBeInTheDocument()
    })
  })

  describe('Details Dialog', () => {
    it('should open details dialog when Details button is clicked', async () => {
      renderComponent()

      const detailsButtons = screen.getAllByRole('button', { name: /Details/i })
      fireEvent.click(detailsButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Expense Details')).toBeInTheDocument()
      })
    })

    it('should display all expense details in dialog', async () => {
      renderComponent()

      const detailsButtons = screen.getAllByRole('button', { name: /Details/i })
      fireEvent.click(detailsButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Expense Details')).toBeInTheDocument()
        expect(screen.getByText('Office Supplies Co')).toBeInTheDocument()
        expect(screen.getByText('Office supplies for the team')).toBeInTheDocument()
      })
    })

    it('should show attachments in details dialog', async () => {
      renderComponent()

      const detailsButtons = screen.getAllByRole('button', { name: /Details/i })
      fireEvent.click(detailsButtons[0])

      await waitFor(() => {
        expect(screen.getByText(/receipt\.pdf/)).toBeInTheDocument()
        expect(screen.getByText(/100\.00 KB/)).toBeInTheDocument()
      })
    })

    it('should close details dialog when close button is clicked', async () => {
      renderComponent()

      const detailsButtons = screen.getAllByRole('button', { name: /Details/i })
      fireEvent.click(detailsButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Expense Details')).toBeInTheDocument()
      })

      const closeButton = screen.getByRole('button', { name: /Close/i })
      fireEvent.click(closeButton)

      await waitFor(() => {
        expect(screen.queryByText('Expense Details')).not.toBeInTheDocument()
      })
    })
  })

  describe('History Dialog', () => {
    it('should open history dialog when History button is clicked', async () => {
      renderComponent()

      const historyButtons = screen.getAllByRole('button', { name: /History/i })
      fireEvent.click(historyButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Approval History')).toBeInTheDocument()
      })
    })

    it('should display approval timeline', async () => {
      renderComponent()

      const historyButtons = screen.getAllByRole('button', { name: /History/i })
      fireEvent.click(historyButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Submitted')).toBeInTheDocument()
        expect(screen.getByText('Approved')).toBeInTheDocument()
      })
    })

    it('should display comments in approval history', async () => {
      renderComponent()

      const historyButtons = screen.getAllByRole('button', { name: /History/i })
      fireEvent.click(historyButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Approved')).toBeInTheDocument()
      })
    })

    it('should show rejection reason in history', async () => {
      renderComponent()

      // Find the rejected expense row and click its history button
      const rows = screen.getAllByRole('row')
      const rejectedRow = rows.find(row => row.textContent.includes('Travel Agency'))

      if (rejectedRow) {
        const historyButton = within(rejectedRow).getByRole('button', { name: /History/i })
        fireEvent.click(historyButton)

        await waitFor(() => {
          expect(screen.getByText('Missing receipts')).toBeInTheDocument()
        })
      }
    })

    it('should close history dialog when close button is clicked', async () => {
      renderComponent()

      const historyButtons = screen.getAllByRole('button', { name: /History/i })
      fireEvent.click(historyButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Approval History')).toBeInTheDocument()
      })

      const closeButtons = screen.getAllByRole('button', { name: /Close/i })
      fireEvent.click(closeButtons[closeButtons.length - 1])

      await waitFor(() => {
        expect(screen.queryByText('Approval History')).not.toBeInTheDocument()
      })
    })
  })

  describe('Statistics Calculations', () => {
    it('should calculate total expense count correctly', () => {
      renderComponent()

      // User1 has 3 expenses
      expect(screen.getByText('3')).toBeInTheDocument()
    })

    it('should calculate total amount correctly', () => {
      renderComponent()

      // Total: 500 + 2000 + 1500 = 4000
      expect(screen.getByText(/\$4,000\.00/)).toBeInTheDocument()
    })

    it('should calculate approved count correctly', () => {
      renderComponent()

      // 1 approved expense
      const approvedCard = screen.getByText('Approved').closest('.stat-card')
      expect(within(approvedCard).getByText('1')).toBeInTheDocument()
    })

    it('should calculate pending count correctly', () => {
      renderComponent()

      // 1 pending expense
      const pendingCard = screen.getByText('Pending').closest('.stat-card')
      expect(within(pendingCard).getByText('1')).toBeInTheDocument()
    })

    it('should calculate rejected count correctly', () => {
      renderComponent()

      // 1 rejected expense
      const rejectedCard = screen.getByText('Rejected').closest('.stat-card')
      expect(within(rejectedCard).getByText('1')).toBeInTheDocument()
    })
  })

  describe('Navigation', () => {
    it('should have link to submit new expense', () => {
      renderComponent()

      const submitButton = screen.getByRole('button', { name: /Submit New Expense/i })
      expect(submitButton).toBeInTheDocument()
    })
  })

  describe('Edge Cases', () => {
    it('should handle null user gracefully', () => {
      useAuth.mockReturnValue({ user: null })

      expect(() => renderComponent()).not.toThrow()
    })

    it('should handle expenses without approval history', () => {
      const expensesWithoutHistory = [{
        ...mockExpenses[0],
        approvalHistory: []
      }]

      useExpenseSubmission.mockReturnValue({
        getAllExpenses: vi.fn(() => expensesWithoutHistory)
      })

      expect(() => renderComponent()).not.toThrow()
    })

    it('should handle expenses without attachments', () => {
      renderComponent()

      const detailsButtons = screen.getAllByRole('button', { name: /Details/i })
      fireEvent.click(detailsButtons[1]) // Second expense has no attachments

      expect(() => screen.getByText('Expense Details')).not.toThrow()
    })

    it('should format dates correctly', () => {
      renderComponent()

      // Check for formatted date display
      expect(screen.getByText(/Jan/i)).toBeInTheDocument()
    })
  })
})
