import React, { createContext, useState, useEffect, useCallback } from 'react'
import { sendEmail } from '../utils/emailNotifications'

export const NotificationContext = createContext()

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  // Load notifications from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('notifications')
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        setNotifications(parsed)
        setUnreadCount(parsed.filter(n => !n.read).length)
      } catch (error) {
        console.error('Error loading notifications:', error)
      }
    }
  }, [])

  // Persist notifications to localStorage
  useEffect(() => {
    if (notifications.length > 0) {
      localStorage.setItem('notifications', JSON.stringify(notifications))
    }
  }, [notifications])

  /**
   * Create a new notification
   */
  const createNotification = useCallback((notificationData) => {
    const notification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: notificationData.type || 'info', // 'info', 'success', 'warning', 'error'
      title: notificationData.title,
      message: notificationData.message,
      read: false,
      userId: notificationData.userId,
      relatedExpenseId: notificationData.relatedExpenseId,
      actionUrl: notificationData.actionUrl,
      createdAt: new Date().toISOString(),
      metadata: notificationData.metadata || {}
    }

    setNotifications(prev => [notification, ...prev])
    setUnreadCount(prev => prev + 1)

    // Send email notification if enabled
    if (notificationData.sendEmail && notificationData.userEmail) {
      sendEmail({
        to: notificationData.userEmail,
        subject: notification.title,
        body: notification.message,
        type: notification.type
      })
    }

    return notification
  }, [])

  /**
   * Mark notification as read
   */
  const markAsRead = useCallback((notificationId) => {
    setNotifications(prev =>
      prev.map(n =>
        n.id === notificationId ? { ...n, read: true } : n
      )
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
  }, [])

  /**
   * Mark all notifications as read for a user
   */
  const markAllAsRead = useCallback((userId) => {
    setNotifications(prev =>
      prev.map(n =>
        n.userId === userId ? { ...n, read: true } : n
      )
    )
    setUnreadCount(0)
  }, [])

  /**
   * Delete a notification
   */
  const deleteNotification = useCallback((notificationId) => {
    setNotifications(prev => {
      const notification = prev.find(n => n.id === notificationId)
      const newNotifications = prev.filter(n => n.id !== notificationId)

      if (notification && !notification.read) {
        setUnreadCount(prevCount => Math.max(0, prevCount - 1))
      }

      return newNotifications
    })
  }, [])

  /**
   * Get notifications for a specific user
   */
  const getUserNotifications = useCallback((userId, options = {}) => {
    let userNotifications = notifications.filter(n => n.userId === userId)

    if (options.unreadOnly) {
      userNotifications = userNotifications.filter(n => !n.read)
    }

    if (options.limit) {
      userNotifications = userNotifications.slice(0, options.limit)
    }

    return userNotifications
  }, [notifications])

  /**
   * Get unread count for a user
   */
  const getUnreadCount = useCallback((userId) => {
    return notifications.filter(n => n.userId === userId && !n.read).length
  }, [notifications])

  /**
   * Clear all notifications for a user
   */
  const clearAllNotifications = useCallback((userId) => {
    setNotifications(prev => prev.filter(n => n.userId !== userId))
    setUnreadCount(0)
  }, [])

  /**
   * Notify expense submitted (to managers and finance)
   */
  const notifyExpenseSubmitted = useCallback((expense, submitter, approvers) => {
    approvers.forEach(approver => {
      createNotification({
        userId: approver.id,
        userEmail: approver.email,
        type: 'info',
        title: 'New Expense Submitted',
        message: `${submitter.name} submitted an expense for $${expense.totalAmount.toFixed(2)} awaiting your approval.`,
        relatedExpenseId: expense.id,
        actionUrl: '/approve-expenses',
        sendEmail: true,
        metadata: {
          expenseId: expense.id,
          submitterId: submitter.id,
          amount: expense.totalAmount
        }
      })
    })
  }, [createNotification])

  /**
   * Notify expense approved
   */
  const notifyExpenseApproved = useCallback((expense, submitter, approver) => {
    createNotification({
      userId: submitter.id,
      userEmail: submitter.email,
      type: 'success',
      title: 'Expense Approved',
      message: `Your expense for $${expense.totalAmount.toFixed(2)} has been approved by ${approver.name}.`,
      relatedExpenseId: expense.id,
      actionUrl: '/my-expenses',
      sendEmail: true,
      metadata: {
        expenseId: expense.id,
        approverId: approver.id,
        amount: expense.totalAmount
      }
    })
  }, [createNotification])

  /**
   * Notify expense rejected
   */
  const notifyExpenseRejected = useCallback((expense, submitter, approver, reason) => {
    createNotification({
      userId: submitter.id,
      userEmail: submitter.email,
      type: 'error',
      title: 'Expense Rejected',
      message: `Your expense for $${expense.totalAmount.toFixed(2)} was rejected by ${approver.name}. Reason: ${reason}`,
      relatedExpenseId: expense.id,
      actionUrl: '/my-expenses',
      sendEmail: true,
      metadata: {
        expenseId: expense.id,
        approverId: approver.id,
        amount: expense.totalAmount,
        reason
      }
    })
  }, [createNotification])

  /**
   * Notify comment added to expense
   */
  const notifyExpenseCommented = useCallback((expense, submitter, commenter, comment) => {
    createNotification({
      userId: submitter.id,
      userEmail: submitter.email,
      type: 'warning',
      title: 'Comment on Your Expense',
      message: `${commenter.name} commented on your expense: "${comment.substring(0, 50)}${comment.length > 50 ? '...' : ''}"`,
      relatedExpenseId: expense.id,
      actionUrl: '/my-expenses',
      sendEmail: true,
      metadata: {
        expenseId: expense.id,
        commenterId: commenter.id,
        comment
      }
    })
  }, [createNotification])

  /**
   * Notify expense moved to next approval level
   */
  const notifyNextApprovalLevel = useCallback((expense, submitter, nextApprovers, level) => {
    nextApprovers.forEach(approver => {
      createNotification({
        userId: approver.id,
        userEmail: approver.email,
        type: 'info',
        title: `${level} Approval Required`,
        message: `Expense from ${submitter.name} for $${expense.totalAmount.toFixed(2)} requires your ${level.toLowerCase()} approval.`,
        relatedExpenseId: expense.id,
        actionUrl: '/approve-expenses',
        sendEmail: true,
        metadata: {
          expenseId: expense.id,
          submitterId: submitter.id,
          level,
          amount: expense.totalAmount
        }
      })
    })
  }, [createNotification])

  const value = {
    notifications,
    unreadCount,
    createNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getUserNotifications,
    getUnreadCount,
    clearAllNotifications,
    // Helper methods for common notifications
    notifyExpenseSubmitted,
    notifyExpenseApproved,
    notifyExpenseRejected,
    notifyExpenseCommented,
    notifyNextApprovalLevel
  }

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}
