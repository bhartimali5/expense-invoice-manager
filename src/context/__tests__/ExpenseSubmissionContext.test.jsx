import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { ExpenseSubmissionProvider, ExpenseSubmissionContext } from '../ExpenseSubmissionContext'
import { AuthProvider } from '../AuthContext'
import { useContext } from 'react'

// Test component to access context
function TestComponent({ onContextValue }) {
  const context = useContext(ExpenseSubmissionContext)
  if (onContextValue) {
    onContextValue(context)
  }
  return <div>Test Component</div>
}

const renderWithProviders = (ui, currentUser = null) => {
  if (currentUser) {
    localStorage.setItem('currentUser', JSON.stringify(currentUser))
  }

  return render(
    <AuthProvider>
      <ExpenseSubmissionProvider>{ui}</ExpenseSubmissionProvider>
    </AuthProvider>
  )
}

describe('ExpenseSubmissionContext', () => {
  const mockUser = {
    id: 'user-1',
    name: 'Test User',
    email: 'test@example.com',
    role: 'Employee',
    department: 'Engineering'
  }

  beforeEach(() => {
    localStorage.clear()
  })

  describe('Provider', () => {
    it('should provide context to children', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
        expect(contextValue.expenses).toBeDefined()
        expect(contextValue.submitExpense).toBeDefined()
      })
    })

    it('should load expenses from localStorage on mount', async () => {
      const storedExpenses = [
        {
          id: 'exp-1',
          vendor: 'Test Vendor',
          totalAmount: 100,
          status: 'pending'
        }
      ]
      localStorage.setItem('expenses', JSON.stringify(storedExpenses))

      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue.expenses).toHaveLength(1)
        expect(contextValue.expenses[0].vendor).toBe('Test Vendor')
      })
    })

    it('should load drafts from localStorage on mount', async () => {
      const storedDrafts = [
        {
          id: 'draft-1',
          vendor: 'Draft Vendor',
          totalAmount: 50
        }
      ]
      localStorage.setItem('expense_drafts', JSON.stringify(storedDrafts))

      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue.drafts).toHaveLength(1)
        expect(contextValue.drafts[0].vendor).toBe('Draft Vendor')
      })
    })
  })

  describe('submitExpense', () => {
    it('should submit a new expense', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const expenseData = {
        vendor: 'Test Vendor',
        totalAmount: 100,
        description: 'Test expense',
        date: '2025-10-10',
        documentType: 'expense',
        attachments: [],
        costSegments: []
      }

      const result = contextValue.submitExpense(expenseData)

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.vendor).toBe('Test Vendor')
      expect(result.submittedBy).toBe(mockUser.name)
      expect(result.submittedById).toBe(mockUser.id)
      expect(result.department).toBe(mockUser.department)
      expect(result.status).toBe('pending')
    })

    it('should throw error if user is not logged in', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />
        // No user provided
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const expenseData = {
        vendor: 'Test Vendor',
        totalAmount: 100
      }

      expect(() => {
        contextValue.submitExpense(expenseData)
      }).toThrow('User must be logged in to submit expenses')
    })

    it('should add expense to expenses array', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const initialCount = contextValue.expenses.length

      contextValue.submitExpense({
        vendor: 'Vendor 1',
        totalAmount: 100
      })

      await waitFor(() => {
        expect(contextValue.expenses.length).toBe(initialCount + 1)
      })
    })

    it('should remove draft when submitting from draft', async () => {
      const draft = {
        id: 'draft-1',
        vendor: 'Draft Vendor',
        totalAmount: 50
      }
      localStorage.setItem('expense_drafts', JSON.stringify([draft]))

      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue.drafts).toHaveLength(1)
      })

      contextValue.submitExpense({
        vendor: 'Draft Vendor',
        totalAmount: 50,
        draftId: 'draft-1'
      })

      await waitFor(() => {
        expect(contextValue.drafts).toHaveLength(0)
      })
    })
  })

  describe('saveDraft', () => {
    it('should save a new draft', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const draftData = {
        vendor: 'Draft Vendor',
        totalAmount: 75
      }

      const result = contextValue.saveDraft(draftData)

      expect(result).toBeDefined()
      expect(result.id).toBeDefined()
      expect(result.vendor).toBe('Draft Vendor')
      expect(result.userId).toBe(mockUser.id)
    })

    it('should update existing draft', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const draft1 = contextValue.saveDraft({
        vendor: 'Original',
        totalAmount: 50
      })

      const draft2 = contextValue.saveDraft({
        id: draft1.id,
        vendor: 'Updated',
        totalAmount: 100
      })

      await waitFor(() => {
        expect(contextValue.drafts).toHaveLength(1)
        expect(contextValue.drafts[0].vendor).toBe('Updated')
        expect(contextValue.drafts[0].totalAmount).toBe(100)
      })
    })

    it('should throw error if user is not logged in', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      expect(() => {
        contextValue.saveDraft({ vendor: 'Test' })
      }).toThrow('User must be logged in to save drafts')
    })
  })

  describe('deleteDraft', () => {
    it('should delete a draft', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const draft = contextValue.saveDraft({
        vendor: 'Test Vendor',
        totalAmount: 50
      })

      await waitFor(() => {
        expect(contextValue.drafts).toHaveLength(1)
      })

      contextValue.deleteDraft(draft.id)

      await waitFor(() => {
        expect(contextValue.drafts).toHaveLength(0)
      })
    })
  })

  describe('getExpensesByUser', () => {
    it('should return expenses for specific user', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      contextValue.submitExpense({
        vendor: 'Vendor 1',
        totalAmount: 100
      })

      await waitFor(() => {
        const userExpenses = contextValue.getExpensesByUser(mockUser.id)
        expect(userExpenses).toHaveLength(1)
        expect(userExpenses[0].submittedById).toBe(mockUser.id)
      })
    })
  })

  describe('getExpensesByDepartment', () => {
    it('should return expenses for specific department', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      contextValue.submitExpense({
        vendor: 'Vendor 1',
        totalAmount: 100
      })

      await waitFor(() => {
        const deptExpenses = contextValue.getExpensesByDepartment('Engineering')
        expect(deptExpenses).toHaveLength(1)
        expect(deptExpenses[0].department).toBe('Engineering')
      })
    })
  })

  describe('getExpensesByStatus', () => {
    it('should return expenses with specific status', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      contextValue.submitExpense({
        vendor: 'Vendor 1',
        totalAmount: 100
      })

      await waitFor(() => {
        const pendingExpenses = contextValue.getExpensesByStatus('pending')
        expect(pendingExpenses).toHaveLength(1)
        expect(pendingExpenses[0].status).toBe('pending')
      })
    })
  })

  describe('updateExpenseStatus', () => {
    it('should update expense status', async () => {
      let contextValue
      renderWithProviders(
        <TestComponent onContextValue={(value) => (contextValue = value)} />,
        mockUser
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const expense = contextValue.submitExpense({
        vendor: 'Vendor 1',
        totalAmount: 100
      })

      contextValue.updateExpenseStatus(expense.id, 'approved', {
        approvedBy: 'Manager',
        approvedAt: new Date().toISOString()
      })

      await waitFor(() => {
        const updated = contextValue.getExpenseById(expense.id)
        expect(updated.status).toBe('approved')
        expect(updated.approvedBy).toBe('Manager')
      })
    })
  })

  describe('Approval Workflow Methods', () => {
    const mockManager = {
      id: 'mgr-1',
      name: 'Manager User',
      email: 'manager@example.com',
      role: 'Manager',
      department: 'Engineering'
    }

    describe('approveExpense', () => {
      it('should approve an expense', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const expense = contextValue.submitExpense({
          vendor: 'Vendor 1',
          totalAmount: 500
        })

        const updatedExpense = contextValue.approveExpense(expense.id, mockManager, 'Looks good')

        expect(updatedExpense.status).toBe('approved')
        expect(updatedExpense.approvedBy).toBe(mockManager.name)
        expect(updatedExpense.approvedById).toBe(mockManager.id)
        expect(updatedExpense.approvedAt).toBeDefined()
      })

      it('should add approval action to history', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const expense = contextValue.submitExpense({
          vendor: 'Vendor 1',
          totalAmount: 500
        })

        const updatedExpense = contextValue.approveExpense(expense.id, mockManager, 'Approved')

        expect(updatedExpense.approvalHistory).toBeDefined()
        expect(updatedExpense.approvalHistory.length).toBeGreaterThan(1)
        const lastAction = updatedExpense.approvalHistory[updatedExpense.approvalHistory.length - 1]
        expect(lastAction.action).toBe('approved')
        expect(lastAction.actionBy).toBe(mockManager.name)
        expect(lastAction.comment).toBe('Approved')
      })

      it('should handle notification callback', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const expense = contextValue.submitExpense({
          vendor: 'Vendor 1',
          totalAmount: 500
        })

        const notificationCallback = vi.fn()
        contextValue.approveExpense(expense.id, mockManager, 'Approved', notificationCallback)

        expect(notificationCallback).toHaveBeenCalled()
      })

      it('should throw error for non-existent expense', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        expect(() => {
          contextValue.approveExpense('non-existent-id', mockManager)
        }).toThrow('Expense not found')
      })
    })

    describe('rejectExpense', () => {
      it('should reject an expense', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const expense = contextValue.submitExpense({
          vendor: 'Vendor 1',
          totalAmount: 500
        })

        const updatedExpense = contextValue.rejectExpense(expense.id, mockManager, 'Missing receipt')

        expect(updatedExpense.status).toBe('rejected')
      })

      it('should add rejection action to history with reason', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const expense = contextValue.submitExpense({
          vendor: 'Vendor 1',
          totalAmount: 500
        })

        const reason = 'Missing required documentation'
        const updatedExpense = contextValue.rejectExpense(expense.id, mockManager, reason)

        const lastAction = updatedExpense.approvalHistory[updatedExpense.approvalHistory.length - 1]
        expect(lastAction.action).toBe('rejected')
        expect(lastAction.comment).toBe(reason)
      })

      it('should handle notification callback', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const expense = contextValue.submitExpense({
          vendor: 'Vendor 1',
          totalAmount: 500
        })

        const notificationCallback = vi.fn()
        contextValue.rejectExpense(expense.id, mockManager, 'Rejected', notificationCallback)

        expect(notificationCallback).toHaveBeenCalled()
      })

      it('should throw error for non-existent expense', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        expect(() => {
          contextValue.rejectExpense('non-existent-id', mockManager, 'Reason')
        }).toThrow('Expense not found')
      })
    })

    describe('commentOnExpense', () => {
      it('should add comment to expense', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const expense = contextValue.submitExpense({
          vendor: 'Vendor 1',
          totalAmount: 500
        })

        const comment = 'Please provide more details'
        const updatedExpense = contextValue.commentOnExpense(expense.id, mockManager, comment)

        const lastAction = updatedExpense.approvalHistory[updatedExpense.approvalHistory.length - 1]
        expect(lastAction.action).toBe('commented')
        expect(lastAction.comment).toBe(comment)
        expect(lastAction.actionBy).toBe(mockManager.name)
      })

      it('should handle notification callback', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const expense = contextValue.submitExpense({
          vendor: 'Vendor 1',
          totalAmount: 500
        })

        const notificationCallback = vi.fn()
        contextValue.commentOnExpense(expense.id, mockManager, 'Comment', notificationCallback)

        expect(notificationCallback).toHaveBeenCalled()
      })

      it('should throw error for non-existent expense', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        expect(() => {
          contextValue.commentOnExpense('non-existent-id', mockManager, 'Comment')
        }).toThrow('Expense not found')
      })
    })

    describe('getApprovalConfig', () => {
      it('should return approval configuration', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const config = contextValue.getApprovalConfig()

        expect(config).toBeDefined()
        expect(config.requireManagerApproval).toBeDefined()
        expect(config.requireFinanceApproval).toBeDefined()
        expect(config.financeApprovalThreshold).toBeDefined()
      })
    })

    describe('updateApprovalConfig', () => {
      it('should update approval configuration', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const newConfig = {
          requireManagerApproval: true,
          requireFinanceApproval: true,
          financeApprovalThreshold: 2000
        }

        contextValue.updateApprovalConfig(newConfig)

        await waitFor(() => {
          const config = contextValue.getApprovalConfig()
          expect(config.financeApprovalThreshold).toBe(2000)
        })
      })

      it('should persist config to localStorage', async () => {
        let contextValue
        renderWithProviders(
          <TestComponent onContextValue={(value) => (contextValue = value)} />,
          mockUser
        )

        await waitFor(() => {
          expect(contextValue).toBeDefined()
        })

        const newConfig = {
          requireManagerApproval: true,
          requireFinanceApproval: true,
          financeApprovalThreshold: 3000
        }

        contextValue.updateApprovalConfig(newConfig)

        await waitFor(() => {
          const saved = JSON.parse(localStorage.getItem('approvalConfig'))
          expect(saved.financeApprovalThreshold).toBe(3000)
        })
      })
    })
  })
})
