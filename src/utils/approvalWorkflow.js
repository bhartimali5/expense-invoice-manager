/**
 * Approval Workflow Utilities
 * Handles approval routing, status transitions, and hierarchy management
 */

/**
 * Expense approval statuses
 */
export const APPROVAL_STATUS = {
  DRAFT: 'draft',
  PENDING_MANAGER: 'pending_manager',
  PENDING_FINANCE: 'pending_finance',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled'
}

/**
 * Approval levels
 */
export const APPROVAL_LEVELS = {
  MANAGER: 'manager',
  FINANCE: 'finance',
  ADMIN: 'admin'
}

/**
 * Default approval hierarchy configuration
 * Can be customized by Admin
 */
export const DEFAULT_APPROVAL_CONFIG = {
  requireManagerApproval: true,
  requireFinanceApproval: true,
  financeApprovalThreshold: 1000, // Amounts >= $1000 require finance approval
  autoApproveBelow: null, // null = always require approval
  approvalLevels: [
    {
      level: APPROVAL_LEVELS.MANAGER,
      required: true,
      threshold: 0
    },
    {
      level: APPROVAL_LEVELS.FINANCE,
      required: true,
      threshold: 1000
    }
  ]
}

/**
 * Get the next approval level based on current status and configuration
 */
export const getNextApprovalLevel = (expense, approvalConfig = DEFAULT_APPROVAL_CONFIG) => {
  // Handle null config by using default
  const config = approvalConfig || DEFAULT_APPROVAL_CONFIG
  const amount = expense.totalAmount || expense.baseAmount || 0

  // If already approved or rejected, no next level
  if (expense.status === APPROVAL_STATUS.APPROVED || expense.status === APPROVAL_STATUS.REJECTED) {
    return null
  }

  // Check if pending manager approval
  if (expense.status === APPROVAL_STATUS.PENDING_MANAGER || !expense.status || expense.status === APPROVAL_STATUS.DRAFT) {
    if (config.requireManagerApproval) {
      return APPROVAL_LEVELS.MANAGER
    }
  }

  // Check if pending finance approval
  if (expense.status === APPROVAL_STATUS.PENDING_MANAGER) {
    if (config.requireFinanceApproval && amount >= config.financeApprovalThreshold) {
      return APPROVAL_LEVELS.FINANCE
    }
    // No finance approval needed, can be fully approved
    return null
  }

  if (expense.status === APPROVAL_STATUS.PENDING_FINANCE) {
    return APPROVAL_LEVELS.FINANCE
  }

  return null
}

/**
 * Determine initial status when expense is submitted
 */
export const getInitialApprovalStatus = (expense, approvalConfig = DEFAULT_APPROVAL_CONFIG) => {
  // Handle null config by using default
  const config = approvalConfig || DEFAULT_APPROVAL_CONFIG
  const amount = expense.totalAmount || expense.baseAmount || 0

  // Check auto-approve threshold
  if (config.autoApproveBelow && amount < config.autoApproveBelow) {
    return APPROVAL_STATUS.APPROVED
  }

  // Start with manager approval
  if (config.requireManagerApproval) {
    return APPROVAL_STATUS.PENDING_MANAGER
  }

  // Skip to finance if no manager approval needed
  if (config.requireFinanceApproval && amount >= config.financeApprovalThreshold) {
    return APPROVAL_STATUS.PENDING_FINANCE
  }

  // No approvals needed (unusual case)
  return APPROVAL_STATUS.APPROVED
}

/**
 * Get next status after approval at current level
 */
export const getNextStatusAfterApproval = (currentStatus, expense, approvalConfig = DEFAULT_APPROVAL_CONFIG) => {
  // Handle null config by using default
  const config = approvalConfig || DEFAULT_APPROVAL_CONFIG
  const amount = expense.totalAmount || expense.baseAmount || 0

  if (currentStatus === APPROVAL_STATUS.PENDING_MANAGER) {
    // Check if finance approval is needed
    if (config.requireFinanceApproval && amount >= config.financeApprovalThreshold) {
      return APPROVAL_STATUS.PENDING_FINANCE
    }
    // No further approval needed
    return APPROVAL_STATUS.APPROVED
  }

  if (currentStatus === APPROVAL_STATUS.PENDING_FINANCE) {
    return APPROVAL_STATUS.APPROVED
  }

  return currentStatus
}

/**
 * Check if user can approve expense at current level
 */
export const canUserApprove = (user, expense, approvalConfig = DEFAULT_APPROVAL_CONFIG) => {
  if (!user || !expense) return false

  const nextLevel = getNextApprovalLevel(expense, approvalConfig)

  // Admin can approve at any level
  if (user.role === 'Admin') {
    return true
  }

  // Manager can approve if it's pending manager approval and it's their department
  if (nextLevel === APPROVAL_LEVELS.MANAGER && user.role === 'Manager') {
    return user.department === expense.department
  }

  // Finance can approve if it's pending finance approval
  if (nextLevel === APPROVAL_LEVELS.FINANCE && user.role === 'Finance') {
    return true
  }

  return false
}

/**
 * Get approvers for an expense based on its current status
 * Returns only the approvers needed at the next level, not all levels
 */
export const getApprovers = (expense, users, approvalConfig = DEFAULT_APPROVAL_CONFIG) => {
  // Handle null config by using default
  const config = approvalConfig || DEFAULT_APPROVAL_CONFIG
  const approvers = []
  const amount = expense.totalAmount || expense.baseAmount || 0

  // Get the next approval level needed
  const nextLevel = getNextApprovalLevel(expense, config)

  // If no approval is needed, return empty array
  if (!nextLevel) {
    return approvers
  }

  // Manager approvers (from same department)
  if (nextLevel === APPROVAL_LEVELS.MANAGER && config.requireManagerApproval) {
    const managers = users.filter(u =>
      (u.role === 'Manager' || u.role === 'Admin') &&
      u.department === expense.department
    )
    approvers.push({
      level: APPROVAL_LEVELS.MANAGER,
      users: managers,
      required: true
    })
  }

  // Finance approvers (if threshold met)
  if (nextLevel === APPROVAL_LEVELS.FINANCE && config.requireFinanceApproval && amount >= config.financeApprovalThreshold) {
    const financeUsers = users.filter(u => u.role === 'Finance' || u.role === 'Admin')
    approvers.push({
      level: APPROVAL_LEVELS.FINANCE,
      users: financeUsers,
      required: true
    })
  }

  return approvers
}

/**
 * Create approval action record
 */
export const createApprovalAction = (user, action, comment = '', metadata = {}) => {
  return {
    id: `action-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    actionBy: user.name,
    actionById: user.id,
    actionByRole: user.role,
    actionByDepartment: user.department,
    action, // 'approved', 'rejected', 'commented'
    comment,
    timestamp: new Date().toISOString(),
    ...metadata
  }
}

/**
 * Get approval history for display
 */
export const getApprovalHistory = (expense) => {
  return expense.approvalHistory || []
}

/**
 * Get status display information
 */
export const getStatusDisplay = (status) => {
  const displays = {
    [APPROVAL_STATUS.DRAFT]: {
      label: 'Draft',
      color: '#9E9E9E',
      icon: '📝',
      description: 'Not yet submitted'
    },
    [APPROVAL_STATUS.PENDING_MANAGER]: {
      label: 'Pending Manager Approval',
      color: '#FF9800',
      icon: '⏳',
      description: 'Awaiting manager review'
    },
    [APPROVAL_STATUS.PENDING_FINANCE]: {
      label: 'Pending Finance Approval',
      color: '#2196F3',
      icon: '💼',
      description: 'Awaiting finance review'
    },
    [APPROVAL_STATUS.APPROVED]: {
      label: 'Approved',
      color: '#4CAF50',
      icon: '✅',
      description: 'Expense approved'
    },
    [APPROVAL_STATUS.REJECTED]: {
      label: 'Rejected',
      color: '#F44336',
      icon: '❌',
      description: 'Expense rejected'
    },
    [APPROVAL_STATUS.CANCELLED]: {
      label: 'Cancelled',
      color: '#9E9E9E',
      icon: '🚫',
      description: 'Expense cancelled'
    }
  }

  return displays[status] || displays[APPROVAL_STATUS.DRAFT]
}

/**
 * Check if expense needs attention from user
 */
export const needsUserAttention = (expense, user) => {
  if (!user) return false

  // Employee needs attention if rejected or commented
  if (expense.submittedById === user.id) {
    if (expense.status === APPROVAL_STATUS.REJECTED) return true

    const recentComments = (expense.approvalHistory || [])
      .filter(h => h.action === 'commented')
      .filter(h => new Date(h.timestamp) > new Date(expense.lastViewedAt || 0))

    return recentComments.length > 0
  }

  // Approver needs attention if they can approve it
  return canUserApprove(user, expense)
}

/**
 * Validate approval configuration
 */
export const validateApprovalConfig = (config) => {
  const errors = {}

  if (config.financeApprovalThreshold !== null && config.financeApprovalThreshold < 0) {
    errors.financeApprovalThreshold = 'Threshold must be 0 or greater'
  }

  if (config.autoApproveBelow !== null && config.autoApproveBelow < 0) {
    errors.autoApproveBelow = 'Auto-approve threshold must be 0 or greater'
  }

  if (config.autoApproveBelow !== null && config.financeApprovalThreshold !== null &&
      config.autoApproveBelow >= config.financeApprovalThreshold) {
    errors.autoApproveBelow = 'Auto-approve threshold must be less than finance threshold'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  }
}
