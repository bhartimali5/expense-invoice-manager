import { useContext } from 'react'
import { NotificationContext } from '../context/NotificationContext'

/**
 * Hook to access notification context
 * @throws {Error} If used outside NotificationProvider
 */
export function useNotifications() {
  const context = useContext(NotificationContext)

  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider')
  }

  return context
}
