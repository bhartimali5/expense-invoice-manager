import React from 'react'
import { render, screen, waitFor, act } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { NotificationProvider } from '../NotificationContext'
import { useNotifications } from '../../hooks/useNotifications'

// Mock localStorage
const localStorageMock = (() => {
  let store = {}
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString()
    },
    removeItem: (key) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    }
  }
})()

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
})

// Test component to access context
const TestComponent = ({ onRender }) => {
  const notifications = useNotifications()

  React.useEffect(() => {
    if (onRender) {
      onRender(notifications)
    }
  }, [notifications, onRender])

  return <div>Test Component</div>
}

describe('NotificationContext', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('NotificationProvider', () => {
    it('should render children', () => {
      render(
        <NotificationProvider>
          <div>Child Component</div>
        </NotificationProvider>
      )

      expect(screen.getByText('Child Component')).toBeInTheDocument()
    })

    it('should load notifications from localStorage on mount', async () => {
      const existingNotifications = [
        {
          id: 'notif-1',
          type: 'info',
          title: 'Test Notification',
          message: 'Test message',
          userId: 'user1',
          read: false,
          createdAt: new Date().toISOString()
        }
      ]
      localStorage.setItem('notifications', JSON.stringify(existingNotifications))

      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue.getAllNotifications()).toHaveLength(1)
      })
    })

    it('should save notifications to localStorage when they change', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      act(() => {
        contextValue.createNotification({
          userId: 'user1',
          type: 'info',
          title: 'Test',
          message: 'Test message'
        })
      })

      await waitFor(() => {
        const saved = JSON.parse(localStorage.getItem('notifications'))
        expect(saved).toHaveLength(1)
        expect(saved[0].title).toBe('Test')
      })
    })
  })

  describe('createNotification', () => {
    it('should create a new notification with all required fields', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let newNotification
      act(() => {
        newNotification = contextValue.createNotification({
          userId: 'user1',
          type: 'success',
          title: 'Success!',
          message: 'Operation completed',
          relatedExpenseId: 'exp123',
          actionUrl: '/expenses/exp123'
        })
      })

      await waitFor(() => {
        expect(newNotification.id).toMatch(/^notif-/)
        expect(newNotification.type).toBe('success')
        expect(newNotification.title).toBe('Success!')
        expect(newNotification.message).toBe('Operation completed')
        expect(newNotification.userId).toBe('user1')
        expect(newNotification.read).toBe(false)
        expect(newNotification.relatedExpenseId).toBe('exp123')
        expect(newNotification.actionUrl).toBe('/expenses/exp123')
        expect(newNotification.createdAt).toBeDefined()
      })
    })

    it('should default to info type if not specified', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let notification
      act(() => {
        notification = contextValue.createNotification({
          userId: 'user1',
          title: 'Test',
          message: 'Test message'
        })
      })

      await waitFor(() => {
        expect(notification.type).toBe('info')
      })
    })

    it('should add notification to the list', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      act(() => {
        contextValue.createNotification({
          userId: 'user1',
          title: 'Test',
          message: 'Test message'
        })
      })

      await waitFor(() => {
        expect(contextValue.getAllNotifications()).toHaveLength(1)
      })
    })
  })

  describe('getUserNotifications', () => {
    it('should return notifications for specific user', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      act(() => {
        contextValue.createNotification({ userId: 'user1', title: 'For User 1', message: 'msg1' })
        contextValue.createNotification({ userId: 'user2', title: 'For User 2', message: 'msg2' })
        contextValue.createNotification({ userId: 'user1', title: 'Another for User 1', message: 'msg3' })
      })

      await waitFor(() => {
        const user1Notifs = contextValue.getUserNotifications('user1')
        expect(user1Notifs).toHaveLength(2)
        expect(user1Notifs.every(n => n.userId === 'user1')).toBe(true)
      })
    })

    it('should limit notifications when limit option is provided', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      act(() => {
        for (let i = 0; i < 10; i++) {
          contextValue.createNotification({ userId: 'user1', title: `Notif ${i}`, message: 'msg' })
        }
      })

      await waitFor(() => {
        const limited = contextValue.getUserNotifications('user1', { limit: 5 })
        expect(limited).toHaveLength(5)
      })
    })

    it('should filter by unread when unreadOnly option is true', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let notifId
      act(() => {
        notifId = contextValue.createNotification({ userId: 'user1', title: 'Test 1', message: 'msg1' }).id
        contextValue.createNotification({ userId: 'user1', title: 'Test 2', message: 'msg2' })
        contextValue.createNotification({ userId: 'user1', title: 'Test 3', message: 'msg3' })
      })

      await waitFor(() => {
        expect(contextValue.getAllNotifications()).toHaveLength(3)
      })

      act(() => {
        contextValue.markAsRead(notifId)
      })

      await waitFor(() => {
        const unreadOnly = contextValue.getUserNotifications('user1', { unreadOnly: true })
        expect(unreadOnly).toHaveLength(2)
        expect(unreadOnly.every(n => !n.read)).toBe(true)
      })
    })
  })

  describe('markAsRead', () => {
    it('should mark a notification as read', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let notifId
      act(() => {
        notifId = contextValue.createNotification({
          userId: 'user1',
          title: 'Test',
          message: 'Test message'
        }).id
      })

      await waitFor(() => {
        const notif = contextValue.getAllNotifications()[0]
        expect(notif.read).toBe(false)
      })

      act(() => {
        contextValue.markAsRead(notifId)
      })

      await waitFor(() => {
        const notif = contextValue.getAllNotifications()[0]
        expect(notif.read).toBe(true)
      })
    })

    it('should not throw error for non-existent notification', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      expect(() => {
        act(() => {
          contextValue.markAsRead('non-existent-id')
        })
      }).not.toThrow()
    })
  })

  describe('markAllAsRead', () => {
    it('should mark all notifications for a user as read', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      act(() => {
        contextValue.createNotification({ userId: 'user1', title: 'Test 1', message: 'msg1' })
        contextValue.createNotification({ userId: 'user1', title: 'Test 2', message: 'msg2' })
        contextValue.createNotification({ userId: 'user2', title: 'Test 3', message: 'msg3' })
      })

      await waitFor(() => {
        expect(contextValue.getUnreadCount('user1')).toBe(2)
      })

      act(() => {
        contextValue.markAllAsRead('user1')
      })

      await waitFor(() => {
        expect(contextValue.getUnreadCount('user1')).toBe(0)
        expect(contextValue.getUnreadCount('user2')).toBe(1)
      })
    })
  })

  describe('deleteNotification', () => {
    it('should delete a notification by id', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let notifId
      act(() => {
        notifId = contextValue.createNotification({
          userId: 'user1',
          title: 'Test',
          message: 'Test message'
        }).id
      })

      await waitFor(() => {
        expect(contextValue.getAllNotifications()).toHaveLength(1)
      })

      act(() => {
        contextValue.deleteNotification(notifId)
      })

      await waitFor(() => {
        expect(contextValue.getAllNotifications()).toHaveLength(0)
      })
    })
  })

  describe('getUnreadCount', () => {
    it('should return correct unread count for user', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      act(() => {
        contextValue.createNotification({ userId: 'user1', title: 'Test 1', message: 'msg1' })
        contextValue.createNotification({ userId: 'user1', title: 'Test 2', message: 'msg2' })
        contextValue.createNotification({ userId: 'user2', title: 'Test 3', message: 'msg3' })
      })

      await waitFor(() => {
        expect(contextValue.getUnreadCount('user1')).toBe(2)
        expect(contextValue.getUnreadCount('user2')).toBe(1)
      })
    })

    it('should update unread count after marking as read', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      let notifId
      act(() => {
        notifId = contextValue.createNotification({ userId: 'user1', title: 'Test 1', message: 'msg1' }).id
        contextValue.createNotification({ userId: 'user1', title: 'Test 2', message: 'msg2' })
      })

      await waitFor(() => {
        expect(contextValue.getUnreadCount('user1')).toBe(2)
      })

      act(() => {
        contextValue.markAsRead(notifId)
      })

      await waitFor(() => {
        expect(contextValue.getUnreadCount('user1')).toBe(1)
      })
    })
  })

  describe('notification helper methods', () => {
    it('notifyExpenseSubmitted should create notifications for all approvers', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const expense = { id: 'exp123', totalAmount: 1000 }
      const submitter = { name: 'John Doe', email: 'john@test.com' }
      const approvers = [
        { id: 'mgr1', email: 'mgr1@test.com', name: 'Manager 1' },
        { id: 'mgr2', email: 'mgr2@test.com', name: 'Manager 2' }
      ]

      act(() => {
        contextValue.notifyExpenseSubmitted(expense, submitter, approvers)
      })

      await waitFor(() => {
        const allNotifs = contextValue.getAllNotifications()
        expect(allNotifs).toHaveLength(2)
        expect(allNotifs.every(n => n.type === 'info')).toBe(true)
        expect(allNotifs.every(n => n.title === 'New Expense Submitted')).toBe(true)
      })
    })

    it('notifyExpenseApproved should notify submitter', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const expense = { id: 'exp123', totalAmount: 1000 }
      const submitter = { id: 'emp1', name: 'John Doe', email: 'john@test.com' }
      const approver = { name: 'Manager', email: 'mgr@test.com' }

      act(() => {
        contextValue.notifyExpenseApproved(expense, submitter, approver)
      })

      await waitFor(() => {
        const notifs = contextValue.getUserNotifications('emp1')
        expect(notifs).toHaveLength(1)
        expect(notifs[0].type).toBe('success')
        expect(notifs[0].title).toBe('Expense Approved')
      })
    })

    it('notifyExpenseRejected should notify submitter with reason', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const expense = { id: 'exp123', totalAmount: 1000 }
      const submitter = { id: 'emp1', name: 'John Doe', email: 'john@test.com' }
      const approver = { name: 'Manager', email: 'mgr@test.com' }
      const reason = 'Missing receipt'

      act(() => {
        contextValue.notifyExpenseRejected(expense, submitter, approver, reason)
      })

      await waitFor(() => {
        const notifs = contextValue.getUserNotifications('emp1')
        expect(notifs).toHaveLength(1)
        expect(notifs[0].type).toBe('error')
        expect(notifs[0].title).toBe('Expense Rejected')
        expect(notifs[0].message).toContain(reason)
      })
    })

    it('notifyExpenseCommented should notify submitter', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const expense = { id: 'exp123', totalAmount: 1000 }
      const submitter = { id: 'emp1', name: 'John Doe', email: 'john@test.com' }
      const commenter = { name: 'Manager', email: 'mgr@test.com' }
      const comment = 'Please provide more details'

      act(() => {
        contextValue.notifyExpenseCommented(expense, submitter, commenter, comment)
      })

      await waitFor(() => {
        const notifs = contextValue.getUserNotifications('emp1')
        expect(notifs).toHaveLength(1)
        expect(notifs[0].type).toBe('info')
        expect(notifs[0].title).toBe('New Comment on Your Expense')
        expect(notifs[0].message).toContain(comment)
      })
    })

    it('notifyNextApprovalLevel should notify next level approvers', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const expense = { id: 'exp123', totalAmount: 1500 }
      const submitter = { name: 'John Doe', email: 'john@test.com' }
      const nextApprovers = [
        { id: 'fin1', email: 'fin1@test.com', name: 'Finance 1' }
      ]
      const level = 'Finance'

      act(() => {
        contextValue.notifyNextApprovalLevel(expense, submitter, nextApprovers, level)
      })

      await waitFor(() => {
        const allNotifs = contextValue.getAllNotifications()
        expect(allNotifs).toHaveLength(1)
        expect(allNotifs[0].userId).toBe('fin1')
        expect(allNotifs[0].message).toContain('Finance')
      })
    })
  })

  describe('edge cases', () => {
    it('should handle empty approvers array', async () => {
      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
      })

      const expense = { id: 'exp123', totalAmount: 1000 }
      const submitter = { name: 'John Doe', email: 'john@test.com' }

      act(() => {
        contextValue.notifyExpenseSubmitted(expense, submitter, [])
      })

      await waitFor(() => {
        expect(contextValue.getAllNotifications()).toHaveLength(0)
      })
    })

    it('should handle corrupted localStorage data', async () => {
      localStorage.setItem('notifications', 'invalid json')

      let contextValue
      render(
        <NotificationProvider>
          <TestComponent onRender={(value) => { contextValue = value }} />
        </NotificationProvider>
      )

      await waitFor(() => {
        expect(contextValue).toBeDefined()
        expect(contextValue.getAllNotifications()).toHaveLength(0)
      })
    })
  })
})
