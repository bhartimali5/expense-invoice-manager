import { useAuth } from './useAuth'
import { getUserPermissions, hasPermission as checkPermission } from '../utils/constants'

export const usePermissions = () => {
  const { user } = useAuth()

  const role = user?.role

  const permissions = getUserPermissions(role)

  const hasPermission = (permission) => {
    return checkPermission(role, permission)
  }

  return {
    ...permissions,
    hasPermission,
    role,
    isAdmin: role === 'Admin',
    isEmployee: role === 'Employee',
    isManager: role === 'Manager',
    isFinance: role === 'Finance'
  }
}
