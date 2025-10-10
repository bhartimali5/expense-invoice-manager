// Available roles in the system
export const ROLES = {
  ADMIN: 'Admin',
  EMPLOYEE: 'Employee',
  MANAGER: 'Manager',
  FINANCE: 'Finance'
}

// Available departments
export const DEPARTMENTS = {
  ADMIN: 'Admin',
  SALES: 'Sales',
  ENGINEERING: 'Engineering',
  MARKETING: 'Marketing',
  FINANCE: 'Finance',
  HR: 'Human Resources',
  UNASSIGNED: 'Unassigned'
}

// Role permissions
export const PERMISSIONS = {
  [ROLES.ADMIN]: {
    canManageUsers: true,
    canSubmitExpenses: true,
    canApproveExpenses: true,
    canViewAllExpenses: true,
    canViewReports: true
  },
  [ROLES.EMPLOYEE]: {
    canManageUsers: false,
    canSubmitExpenses: true,
    canApproveExpenses: false,
    canViewAllExpenses: false,
    canViewReports: false
  },
  [ROLES.MANAGER]: {
    canManageUsers: false,
    canSubmitExpenses: true,
    canApproveExpenses: true,      // Only their department
    canViewAllExpenses: false,     // Only their department
    canViewReports: true           // Only their department
  },
  [ROLES.FINANCE]: {
    canManageUsers: false,
    canSubmitExpenses: false,
    canApproveExpenses: true,      // All departments
    canViewAllExpenses: true,      // All departments
    canViewReports: true           // All departments
  }
}

// Helper function to get user permissions
export const getUserPermissions = (role) => {
  return PERMISSIONS[role] || PERMISSIONS[ROLES.EMPLOYEE]
}

// Helper function to check if user has permission
export const hasPermission = (role, permission) => {
  const permissions = getUserPermissions(role)
  return permissions[permission] || false
}

// Get list of all roles for dropdowns
export const getRolesList = () => {
  return Object.values(ROLES)
}

// Get list of all departments for dropdowns
export const getDepartmentsList = () => {
  return Object.values(DEPARTMENTS)
}
