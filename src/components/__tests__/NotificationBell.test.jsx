import React from 'react'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { BrowserRouter } from 'react-router-dom'
import NotificationBell from '../NotificationBell'
import { useAuth } from '../../hooks/useAuth'
import { useNotifications } from '../../hooks/useNotifications'

// Mock the hooks
vi.mock('../../hooks/useAuth')
vi.mock('../../hooks/useNotifications')

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate
  }
})

describe('NotificationBell', () => {
  const mockUser = {
    id: 'user1',
    name: 'John Doe',
    email: 'john@test.com',
    role: 'Employee'
  }

  const mockNotifications = [
    {
      id: 'notif1',
      type: 'info',
      title: 'New Expense Submitted',
      message: 'Jane Smith submitted an expense for $500.00',
      read: false,
      userId: 'user1',
      createdAt: new Date(Date.now() - 60000).toISOString(), // 1 minute ago
      actionUrl: '/approve-expenses'
    },
    {
      id: 'notif2',
      type: 'success',
      title: 'Expense Approved',
      message: 'Your expense has been approved',
      read: true,
      userId: 'user1',
      createdAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
      actionUrl: '/my-expenses'
    },
    {
      id: 'notif3',
      type: 'error',
      title: 'Expense Rejected',
      message: 'Your expense was rejected',
      read: false,
      userId: 'user1',
      createdAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
      actionUrl: '/my-expenses'
    }
  ]

  const mockGetUserNotifications = vi.fn()
  const mockGetUnreadCount = vi.fn()
  const mockMarkAsRead = vi.fn()
  const mockMarkAllAsRead = vi.fn()
  const mockDeleteNotification = vi.fn()

  beforeEach(() => {
    useAuth.mockReturnValue({ user: mockUser })
    useNotifications.mockReturnValue({
      getUserNotifications: mockGetUserNotifications,
      getUnreadCount: mockGetUnreadCount,
      markAsRead: mockMarkAsRead,
      markAllAsRead: mockMarkAllAsRead,
      deleteNotification: mockDeleteNotification
    })
    mockGetUserNotifications.mockReturnValue(mockNotifications)
    mockGetUnreadCount.mockReturnValue(2)
    vi.clearAllMocks()
  })

  const renderComponent = () => {
    return render(
      <BrowserRouter>
        <NotificationBell />
      </BrowserRouter>
    )
  }

  describe('Rendering', () => {
    it('should render notification bell button', () => {
      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      expect(bellButton).toBeInTheDocument()
    })

    it('should display unread count badge', () => {
      renderComponent()

      expect(screen.getByText('2')).toBeInTheDocument()
    })

    it('should display 99+ for counts over 99', () => {
      mockGetUnreadCount.mockReturnValue(150)

      renderComponent()

      expect(screen.getByText('99+')).toBeInTheDocument()
    })

    it('should not display badge when count is 0', () => {
      mockGetUnreadCount.mockReturnValue(0)

      renderComponent()

      expect(screen.queryByText('0')).not.toBeInTheDocument()
    })

    it('should not render when user is null', () => {
      useAuth.mockReturnValue({ user: null })

      const { container } = renderComponent()

      expect(container.firstChild).toBeNull()
    })
  })

  describe('Dropdown Interaction', () => {
    it('should open dropdown when bell is clicked', async () => {
      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)

      await waitFor(() => {
        expect(screen.getByText('Notifications')).toBeInTheDocument()
      })
    })

    it('should load notifications when dropdown opens', async () => {
      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)

      await waitFor(() => {
        expect(mockGetUserNotifications).toHaveBeenCalledWith('user1', { limit: 20 })
      })
    })

    it('should close dropdown when clicking outside', async () => {
      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)

      await waitFor(() => {
        expect(screen.getByText('Notifications')).toBeInTheDocument()
      })

      fireEvent.mouseDown(document.body)

      await waitFor(() => {
        expect(screen.queryByText('Mark all read')).not.toBeInTheDocument()
      })
    })

    it('should toggle dropdown when bell is clicked multiple times', async () => {
      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })

      fireEvent.click(bellButton)
      await waitFor(() => {
        expect(screen.getByText('Notifications')).toBeInTheDocument()
      })

      fireEvent.click(bellButton)
      await waitFor(() => {
        expect(screen.queryByText('Mark all read')).not.toBeInTheDocument()
      })
    })
  })

  describe('Notifications Display', () => {
    beforeEach(async () => {
      renderComponent()
      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)
      await waitFor(() => {
        expect(screen.getByText('Notifications')).toBeInTheDocument()
      })
    })

    it('should display all notifications', () => {
      expect(screen.getByText('New Expense Submitted')).toBeInTheDocument()
      expect(screen.getByText('Expense Approved')).toBeInTheDocument()
      expect(screen.getByText('Expense Rejected')).toBeInTheDocument()
    })

    it('should display notification messages', () => {
      expect(screen.getByText(/Jane Smith submitted an expense/)).toBeInTheDocument()
      expect(screen.getByText(/Your expense has been approved/)).toBeInTheDocument()
      expect(screen.getByText(/Your expense was rejected/)).toBeInTheDocument()
    })

    it('should display notification icons based on type', () => {
      expect(screen.getByText('ℹ️')).toBeInTheDocument() // info
      expect(screen.getByText('✅')).toBeInTheDocument() // success
      expect(screen.getByText('❌')).toBeInTheDocument() // error
    })

    it('should highlight unread notifications', () => {
      const unreadNotifications = screen.getAllByRole('generic').filter(el =>
        el.className && el.className.includes('notification-item unread')
      )
      expect(unreadNotifications.length).toBe(2)
    })

    it('should show relative timestamps', () => {
      expect(screen.getByText('1m ago')).toBeInTheDocument()
      expect(screen.getByText('1h ago')).toBeInTheDocument()
      expect(screen.getByText('1d ago')).toBeInTheDocument()
    })

    it('should show unread dot on unread notifications', () => {
      const unreadDots = screen.getAllByRole('generic').filter(el =>
        el.className && el.className.includes('unread-dot')
      )
      expect(unreadDots.length).toBe(2)
    })
  })

  describe('Empty State', () => {
    it('should show empty state when no notifications', async () => {
      mockGetUserNotifications.mockReturnValue([])

      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)

      await waitFor(() => {
        expect(screen.getByText('No notifications')).toBeInTheDocument()
      })
    })
  })

  describe('Mark as Read', () => {
    beforeEach(async () => {
      renderComponent()
      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)
      await waitFor(() => {
        expect(screen.getByText('Notifications')).toBeInTheDocument()
      })
    })

    it('should show mark all read button when there are unread notifications', () => {
      expect(screen.getByRole('button', { name: /Mark all read/i })).toBeInTheDocument()
    })

    it('should mark notification as read when clicked', async () => {
      const notification = screen.getByText('New Expense Submitted').closest('.notification-item')
      fireEvent.click(notification)

      await waitFor(() => {
        expect(mockMarkAsRead).toHaveBeenCalledWith('notif1')
      })
    })

    it('should not mark already read notification again', async () => {
      const notification = screen.getByText('Expense Approved').closest('.notification-item')
      fireEvent.click(notification)

      await waitFor(() => {
        expect(mockMarkAsRead).not.toHaveBeenCalled()
      })
    })

    it('should mark all as read when button is clicked', async () => {
      const markAllButton = screen.getByRole('button', { name: /Mark all read/i })
      fireEvent.click(markAllButton)

      await waitFor(() => {
        expect(mockMarkAllAsRead).toHaveBeenCalledWith('user1')
      })
    })
  })

  describe('Navigation', () => {
    beforeEach(async () => {
      renderComponent()
      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)
      await waitFor(() => {
        expect(screen.getByText('Notifications')).toBeInTheDocument()
      })
    })

    it('should navigate to action URL when notification is clicked', async () => {
      const notification = screen.getByText('New Expense Submitted').closest('.notification-item')
      fireEvent.click(notification)

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/approve-expenses')
      })
    })

    it('should close dropdown after navigation', async () => {
      const notification = screen.getByText('New Expense Submitted').closest('.notification-item')
      fireEvent.click(notification)

      await waitFor(() => {
        expect(screen.queryByText('Mark all read')).not.toBeInTheDocument()
      })
    })

    it('should navigate to all notifications page', async () => {
      const viewAllButton = screen.getByRole('button', { name: /View All Notifications/i })
      fireEvent.click(viewAllButton)

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/notifications')
      })
    })
  })

  describe('Delete Notification', () => {
    beforeEach(async () => {
      renderComponent()
      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)
      await waitFor(() => {
        expect(screen.getByText('Notifications')).toBeInTheDocument()
      })
    })

    it('should display delete button for each notification', () => {
      const deleteButtons = screen.getAllByLabelText(/Delete notification/i)
      expect(deleteButtons.length).toBe(3)
    })

    it('should delete notification when delete button is clicked', async () => {
      const deleteButtons = screen.getAllByLabelText(/Delete notification/i)
      fireEvent.click(deleteButtons[0])

      await waitFor(() => {
        expect(mockDeleteNotification).toHaveBeenCalledWith('notif1')
      })
    })

    it('should not navigate when delete button is clicked', async () => {
      const deleteButtons = screen.getAllByLabelText(/Delete notification/i)
      fireEvent.click(deleteButtons[0])

      await waitFor(() => {
        expect(mockNavigate).not.toHaveBeenCalled()
      })
    })
  })

  describe('Footer', () => {
    beforeEach(async () => {
      renderComponent()
      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)
      await waitFor(() => {
        expect(screen.getByText('Notifications')).toBeInTheDocument()
      })
    })

    it('should show View All Notifications button', () => {
      expect(screen.getByRole('button', { name: /View All Notifications/i })).toBeInTheDocument()
    })

    it('should not show footer when there are no notifications', async () => {
      mockGetUserNotifications.mockReturnValue([])

      // Re-render with no notifications
      const { container } = render(
        <BrowserRouter>
          <NotificationBell />
        </BrowserRouter>
      )

      const bellButton = screen.getAllByRole('button', { name: /Notifications/i })[1]
      fireEvent.click(bellButton)

      await waitFor(() => {
        expect(screen.queryByRole('button', { name: /View All Notifications/i })).not.toBeInTheDocument()
      })
    })
  })

  describe('Timestamp Formatting', () => {
    it('should show "Just now" for very recent notifications', async () => {
      const recentNotif = [{
        ...mockNotifications[0],
        createdAt: new Date().toISOString()
      }]
      mockGetUserNotifications.mockReturnValue(recentNotif)

      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)

      await waitFor(() => {
        expect(screen.getByText('Just now')).toBeInTheDocument()
      })
    })

    it('should show full date for old notifications', async () => {
      const oldNotif = [{
        ...mockNotifications[0],
        createdAt: new Date('2024-01-01').toISOString()
      }]
      mockGetUserNotifications.mockReturnValue(oldNotif)

      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)

      await waitFor(() => {
        // Should show formatted date like "1/1/2024"
        expect(screen.getByText(/1\/1\/2024/)).toBeInTheDocument()
      })
    })
  })

  describe('Edge Cases', () => {
    it('should handle notifications without actionUrl', async () => {
      const notifsWithoutUrl = [{
        ...mockNotifications[0],
        actionUrl: null
      }]
      mockGetUserNotifications.mockReturnValue(notifsWithoutUrl)

      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)

      await waitFor(() => {
        const notification = screen.getByText('New Expense Submitted').closest('.notification-item')
        fireEvent.click(notification)

        // Should only mark as read, not navigate
        expect(mockMarkAsRead).toHaveBeenCalled()
        expect(mockNavigate).not.toHaveBeenCalled()
      })
    })

    it('should handle getUserNotifications error gracefully', async () => {
      mockGetUserNotifications.mockImplementation(() => {
        throw new Error('Failed to load')
      })

      expect(() => renderComponent()).not.toThrow()
    })

    it('should handle multiple rapid clicks on bell', async () => {
      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })

      fireEvent.click(bellButton)
      fireEvent.click(bellButton)
      fireEvent.click(bellButton)

      // Should not cause errors
      expect(() => bellButton).not.toThrow()
    })
  })

  describe('Accessibility', () => {
    it('should have aria-label on bell button', () => {
      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      expect(bellButton).toHaveAttribute('aria-label', 'Notifications')
    })

    it('should have aria-label on delete buttons', async () => {
      renderComponent()

      const bellButton = screen.getByRole('button', { name: /Notifications/i })
      fireEvent.click(bellButton)

      await waitFor(() => {
        const deleteButtons = screen.getAllByLabelText(/Delete notification/i)
        expect(deleteButtons.length).toBeGreaterThan(0)
      })
    })
  })
})
