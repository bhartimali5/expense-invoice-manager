import { describe, it, expect } from 'vitest'
import {
  APPROVAL_STATUS,
  APPROVAL_LEVELS,
  DEFAULT_APPROVAL_CONFIG,
  getInitialApprovalStatus,
  getNextStatusAfterApproval,
  canUserApprove,
  getApprovers,
  getNextApprovalLevel,
  getStatusDisplay,
  createApprovalAction
} from '../approvalWorkflow'

describe('approvalWorkflow utilities', () => {
  describe('APPROVAL_STATUS constants', () => {
    it('should have all required status constants', () => {
      expect(APPROVAL_STATUS.DRAFT).toBe('draft')
      expect(APPROVAL_STATUS.PENDING_MANAGER).toBe('pending_manager')
      expect(APPROVAL_STATUS.PENDING_FINANCE).toBe('pending_finance')
      expect(APPROVAL_STATUS.APPROVED).toBe('approved')
      expect(APPROVAL_STATUS.REJECTED).toBe('rejected')
      expect(APPROVAL_STATUS.CANCELLED).toBe('cancelled')
    })
  })

  describe('APPROVAL_LEVELS constants', () => {
    it('should have all required approval levels', () => {
      expect(APPROVAL_LEVELS.MANAGER).toBe('manager')
      expect(APPROVAL_LEVELS.FINANCE).toBe('finance')
    })
  })

  describe('DEFAULT_APPROVAL_CONFIG', () => {
    it('should have correct default configuration', () => {
      expect(DEFAULT_APPROVAL_CONFIG.requireManagerApproval).toBe(true)
      expect(DEFAULT_APPROVAL_CONFIG.requireFinanceApproval).toBe(true)
      expect(DEFAULT_APPROVAL_CONFIG.financeApprovalThreshold).toBe(1000)
      expect(DEFAULT_APPROVAL_CONFIG.autoApproveBelow).toBe(null)
      expect(DEFAULT_APPROVAL_CONFIG.approvalLevels).toHaveLength(2)
    })
  })

  describe('getInitialApprovalStatus', () => {
    it('should return auto-approved status for expenses below auto-approve threshold', () => {
      const expense = { totalAmount: 30 }
      const config = { ...DEFAULT_APPROVAL_CONFIG, autoApproveBelow: 50 }

      const status = getInitialApprovalStatus(expense, config)

      expect(status).toBe(APPROVAL_STATUS.APPROVED)
    })

    it('should return pending_manager when manager approval is required', () => {
      const expense = { totalAmount: 100 }
      const config = { ...DEFAULT_APPROVAL_CONFIG, autoApproveBelow: null }

      const status = getInitialApprovalStatus(expense, config)

      expect(status).toBe(APPROVAL_STATUS.PENDING_MANAGER)
    })

    it('should return pending_finance when manager approval is not required but finance is', () => {
      const expense = { totalAmount: 1500 }
      const config = {
        ...DEFAULT_APPROVAL_CONFIG,
        requireManagerApproval: false,
        requireFinanceApproval: true,
        financeApprovalThreshold: 1000
      }

      const status = getInitialApprovalStatus(expense, config)

      expect(status).toBe(APPROVAL_STATUS.PENDING_FINANCE)
    })

    it('should return approved when no approvals are required', () => {
      const expense = { totalAmount: 100 }
      const config = {
        ...DEFAULT_APPROVAL_CONFIG,
        requireManagerApproval: false,
        requireFinanceApproval: false
      }

      const status = getInitialApprovalStatus(expense, config)

      expect(status).toBe(APPROVAL_STATUS.APPROVED)
    })

    it('should use baseAmount if totalAmount is not available', () => {
      const expense = { baseAmount: 40 }
      const config = { ...DEFAULT_APPROVAL_CONFIG, autoApproveBelow: 50 }

      const status = getInitialApprovalStatus(expense, config)

      expect(status).toBe(APPROVAL_STATUS.APPROVED)
    })
  })

  describe('getNextStatusAfterApproval', () => {
    it('should move from pending_manager to approved if finance approval not needed', () => {
      const expense = { totalAmount: 500 }
      const config = { ...DEFAULT_APPROVAL_CONFIG, financeApprovalThreshold: 1000 }

      const nextStatus = getNextStatusAfterApproval(
        APPROVAL_STATUS.PENDING_MANAGER,
        expense,
        config
      )

      expect(nextStatus).toBe(APPROVAL_STATUS.APPROVED)
    })

    it('should move from pending_manager to pending_finance if amount is above threshold', () => {
      const expense = { totalAmount: 1500 }
      const config = { ...DEFAULT_APPROVAL_CONFIG, financeApprovalThreshold: 1000 }

      const nextStatus = getNextStatusAfterApproval(
        APPROVAL_STATUS.PENDING_MANAGER,
        expense,
        config
      )

      expect(nextStatus).toBe(APPROVAL_STATUS.PENDING_FINANCE)
    })

    it('should move from pending_finance to approved', () => {
      const expense = { totalAmount: 1500 }
      const config = DEFAULT_APPROVAL_CONFIG

      const nextStatus = getNextStatusAfterApproval(
        APPROVAL_STATUS.PENDING_FINANCE,
        expense,
        config
      )

      expect(nextStatus).toBe(APPROVAL_STATUS.APPROVED)
    })

    it('should return approved for already approved expenses', () => {
      const expense = { totalAmount: 500 }
      const config = DEFAULT_APPROVAL_CONFIG

      const nextStatus = getNextStatusAfterApproval(
        APPROVAL_STATUS.APPROVED,
        expense,
        config
      )

      expect(nextStatus).toBe(APPROVAL_STATUS.APPROVED)
    })
  })

  describe('canUserApprove', () => {
    const config = DEFAULT_APPROVAL_CONFIG

    it('should allow Admin to approve any expense', () => {
      const admin = { id: '1', role: 'Admin', department: 'Engineering' }
      const expense = { status: APPROVAL_STATUS.PENDING_MANAGER, department: 'Sales' }

      expect(canUserApprove(admin, expense, config)).toBe(true)
    })

    it('should allow Manager to approve expenses from their department', () => {
      const manager = { id: '2', role: 'Manager', department: 'Engineering' }
      const expense = { status: APPROVAL_STATUS.PENDING_MANAGER, department: 'Engineering' }

      expect(canUserApprove(manager, expense, config)).toBe(true)
    })

    it('should not allow Manager to approve expenses from other departments', () => {
      const manager = { id: '2', role: 'Manager', department: 'Engineering' }
      const expense = { status: APPROVAL_STATUS.PENDING_MANAGER, department: 'Sales' }

      expect(canUserApprove(manager, expense, config)).toBe(false)
    })

    it('should allow Finance to approve expenses pending finance approval', () => {
      const finance = { id: '3', role: 'Finance', department: 'Finance' }
      const expense = { status: APPROVAL_STATUS.PENDING_FINANCE, department: 'Engineering' }

      expect(canUserApprove(finance, expense, config)).toBe(true)
    })

    it('should not allow Finance to approve expenses pending manager approval', () => {
      const finance = { id: '3', role: 'Finance', department: 'Finance' }
      const expense = { status: APPROVAL_STATUS.PENDING_MANAGER, department: 'Engineering' }

      expect(canUserApprove(finance, expense, config)).toBe(false)
    })

    it('should not allow Employee to approve any expense', () => {
      const employee = { id: '4', role: 'Employee', department: 'Engineering' }
      const expense = { status: APPROVAL_STATUS.PENDING_MANAGER, department: 'Engineering' }

      expect(canUserApprove(employee, expense, config)).toBe(false)
    })

    it('should return false for null user', () => {
      const expense = { status: APPROVAL_STATUS.PENDING_MANAGER, department: 'Engineering' }

      expect(canUserApprove(null, expense, config)).toBe(false)
    })

    it('should return false for null expense', () => {
      const user = { id: '1', role: 'Admin', department: 'Engineering' }

      expect(canUserApprove(user, null, config)).toBe(false)
    })
  })

  describe('getApprovers', () => {
    const users = [
      { id: '1', name: 'Admin User', email: 'admin@test.com', role: 'Admin', department: 'Admin' },
      { id: '2', name: 'Manager Eng', email: 'mgr-eng@test.com', role: 'Manager', department: 'Engineering' },
      { id: '3', name: 'Manager Sales', email: 'mgr-sales@test.com', role: 'Manager', department: 'Sales' },
      { id: '4', name: 'Finance User', email: 'finance@test.com', role: 'Finance', department: 'Finance' },
      { id: '5', name: 'Employee', email: 'emp@test.com', role: 'Employee', department: 'Engineering' }
    ]

    it('should return managers from the expense department for pending_manager status', () => {
      const expense = { status: APPROVAL_STATUS.PENDING_MANAGER, department: 'Engineering', totalAmount: 500 }
      const config = DEFAULT_APPROVAL_CONFIG

      const approvers = getApprovers(expense, users, config)

      expect(approvers).toHaveLength(1)
      expect(approvers[0].level).toBe(APPROVAL_LEVELS.MANAGER)
      expect(approvers[0].users).toHaveLength(1) // Only Manager from Engineering department
      expect(approvers[0].users.map(u => u.id)).toContain('2')
    })

    it('should return finance users for pending_finance status', () => {
      const expense = { status: APPROVAL_STATUS.PENDING_FINANCE, department: 'Engineering', totalAmount: 1500 }
      const config = DEFAULT_APPROVAL_CONFIG

      const approvers = getApprovers(expense, users, config)

      expect(approvers).toHaveLength(1)
      expect(approvers[0].level).toBe(APPROVAL_LEVELS.FINANCE)
      expect(approvers[0].users).toHaveLength(2) // Finance + Admin
      expect(approvers[0].users.map(u => u.id)).toContain('4')
      expect(approvers[0].users.map(u => u.id)).toContain('1')
    })

    it('should return empty array for approved expenses', () => {
      const expense = { status: APPROVAL_STATUS.APPROVED, department: 'Engineering' }
      const config = DEFAULT_APPROVAL_CONFIG

      const approvers = getApprovers(expense, users, config)

      expect(approvers).toHaveLength(0)
    })
  })

  describe('getNextApprovalLevel', () => {
    it('should return manager for pending_manager status', () => {
      const expense = { status: APPROVAL_STATUS.PENDING_MANAGER }
      const config = DEFAULT_APPROVAL_CONFIG

      const level = getNextApprovalLevel(expense, config)

      expect(level).toBe(APPROVAL_LEVELS.MANAGER)
    })

    it('should return finance for pending_finance status', () => {
      const expense = { status: APPROVAL_STATUS.PENDING_FINANCE }
      const config = DEFAULT_APPROVAL_CONFIG

      const level = getNextApprovalLevel(expense, config)

      expect(level).toBe(APPROVAL_LEVELS.FINANCE)
    })

    it('should return null for approved status', () => {
      const expense = { status: APPROVAL_STATUS.APPROVED }
      const config = DEFAULT_APPROVAL_CONFIG

      const level = getNextApprovalLevel(expense, config)

      expect(level).toBe(null)
    })

    it('should return null for rejected status', () => {
      const expense = { status: APPROVAL_STATUS.REJECTED }
      const config = DEFAULT_APPROVAL_CONFIG

      const level = getNextApprovalLevel(expense, config)

      expect(level).toBe(null)
    })
  })

  describe('getStatusDisplay', () => {
    it('should return correct display for pending_manager', () => {
      const display = getStatusDisplay(APPROVAL_STATUS.PENDING_MANAGER)

      expect(display.label).toBe('Pending Manager Approval')
      expect(display.icon).toBe('⏳')
      expect(display.color).toBe('#FF9800')
    })

    it('should return correct display for pending_finance', () => {
      const display = getStatusDisplay(APPROVAL_STATUS.PENDING_FINANCE)

      expect(display.label).toBe('Pending Finance Approval')
      expect(display.icon).toBe('💼')
      expect(display.color).toBe('#2196F3')
    })

    it('should return correct display for approved', () => {
      const display = getStatusDisplay(APPROVAL_STATUS.APPROVED)

      expect(display.label).toBe('Approved')
      expect(display.icon).toBe('✅')
      expect(display.color).toBe('#4CAF50')
    })

    it('should return correct display for rejected', () => {
      const display = getStatusDisplay(APPROVAL_STATUS.REJECTED)

      expect(display.label).toBe('Rejected')
      expect(display.icon).toBe('❌')
      expect(display.color).toBe('#F44336')
    })

    it('should return correct display for draft', () => {
      const display = getStatusDisplay(APPROVAL_STATUS.DRAFT)

      expect(display.label).toBe('Draft')
      expect(display.icon).toBe('📝')
      expect(display.color).toBe('#9E9E9E')
    })

    it('should return draft as fallback for invalid status', () => {
      const display = getStatusDisplay('invalid_status')

      expect(display.label).toBe('Draft')
      expect(display.icon).toBe('📝')
      expect(display.color).toBe('#9E9E9E')
    })
  })

  describe('createApprovalAction', () => {
    const user = {
      id: 'user123',
      name: 'Test User',
      role: 'Manager'
    }

    it('should create an approval action with all required fields', () => {
      const action = createApprovalAction(user, 'approved', 'Looks good!')

      expect(action.id).toBeDefined()
      expect(action.id).toMatch(/^action-/)
      expect(action.actionBy).toBe('Test User')
      expect(action.actionById).toBe('user123')
      expect(action.actionByRole).toBe('Manager')
      expect(action.action).toBe('approved')
      expect(action.comment).toBe('Looks good!')
      expect(action.timestamp).toBeDefined()
    })

    it('should create action without comment', () => {
      const action = createApprovalAction(user, 'approved')

      expect(action.comment).toBe('')
    })

    it('should have valid timestamp', () => {
      const before = Date.now()
      const action = createApprovalAction(user, 'approved')
      const after = Date.now()

      const actionTime = new Date(action.timestamp).getTime()
      expect(actionTime).toBeGreaterThanOrEqual(before)
      expect(actionTime).toBeLessThanOrEqual(after)
    })

    it('should generate unique IDs for multiple actions', () => {
      const action1 = createApprovalAction(user, 'approved')
      const action2 = createApprovalAction(user, 'commented')

      expect(action1.id).not.toBe(action2.id)
    })
  })

  describe('Edge cases and error handling', () => {
    it('should handle expense with zero amount', () => {
      const expense = { totalAmount: 0 }
      const config = DEFAULT_APPROVAL_CONFIG

      const status = getInitialApprovalStatus(expense, config)

      expect(status).toBe(APPROVAL_STATUS.PENDING_MANAGER)
    })

    it('should handle expense exactly at threshold', () => {
      const expense = { totalAmount: 1000 }
      const config = { ...DEFAULT_APPROVAL_CONFIG, financeApprovalThreshold: 1000 }

      const nextStatus = getNextStatusAfterApproval(
        APPROVAL_STATUS.PENDING_MANAGER,
        expense,
        config
      )

      expect(nextStatus).toBe(APPROVAL_STATUS.PENDING_FINANCE)
    })

    it('should handle negative amounts gracefully', () => {
      const expense = { totalAmount: -100 }
      const config = DEFAULT_APPROVAL_CONFIG

      const status = getInitialApprovalStatus(expense, config)

      expect(status).toBeDefined()
    })

    it('should handle missing approval config gracefully', () => {
      const user = { id: '1', role: 'Manager', department: 'Engineering' }
      const expense = { status: APPROVAL_STATUS.PENDING_MANAGER, department: 'Engineering' }

      expect(() => canUserApprove(user, expense, null)).not.toThrow()
    })
  })
})
