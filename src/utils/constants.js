// Available roles in the system
export const ROLES = {
  ADMIN: 'Admin',
  EMPLOYEE: 'Employee',
  MANAGER: 'Manager',
  FINANCE: 'Finance'
}

// Default departments (cannot be deleted)
export const DEFAULT_DEPARTMENTS = {
  ADMIN: 'Admin',
  UNASSIGNED: 'Unassigned'
}

// Available departments (backward compatibility)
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
    canManageDepartments: true,
    canSubmitExpenses: true,
    canApproveExpenses: true,
    canViewAllExpenses: true,
    canViewReports: true
  },
  [ROLES.EMPLOYEE]: {
    canManageUsers: false,
    canManageDepartments: false,
    canSubmitExpenses: true,
    canApproveExpenses: false,
    canViewAllExpenses: false,
    canViewReports: false
  },
  [ROLES.MANAGER]: {
    canManageUsers: false,
    canManageDepartments: false,
    canSubmitExpenses: true,
    canApproveExpenses: true,      // Only their department
    canViewAllExpenses: false,     // Only their department
    canViewReports: true           // Only their department
  },
  [ROLES.FINANCE]: {
    canManageUsers: false,
    canManageDepartments: false,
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

// Get list of all departments for dropdowns (now dynamic)
export const getDepartmentsList = () => {
  const customDepartments = JSON.parse(localStorage.getItem('departments') || '[]')
  const defaultDepts = Object.values(DEPARTMENTS)

  // Merge default departments with custom ones, removing duplicates
  const allDepts = [...new Set([...defaultDepts, ...customDepartments.map(d => d.name)])]
  return allDepts.sort()
}

// Initialize default departments in localStorage if not present
export const initializeDepartments = () => {
  const stored = localStorage.getItem('departments')
  if (!stored) {
    const defaultDepts = Object.values(DEPARTMENTS).map((name, index) => ({
      id: `dept-${Date.now()}-${index}`,
      name,
      isDefault: Object.values(DEFAULT_DEPARTMENTS).includes(name),
      createdAt: new Date().toISOString()
    }))
    localStorage.setItem('departments', JSON.stringify(defaultDepts))
  }
}
