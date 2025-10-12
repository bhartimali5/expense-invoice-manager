/**
 * Email Notification Utility
 * Simulates email sending for development
 * In production, this would integrate with an email service like SendGrid, AWS SES, etc.
 */

/**
 * Send email notification
 * @param {Object} emailData - Email configuration
 * @param {string} emailData.to - Recipient email address
 * @param {string} emailData.subject - Email subject
 * @param {string} emailData.body - Email body content
 * @param {string} emailData.type - Notification type ('info', 'success', 'warning', 'error')
 */
export const sendEmail = (emailData) => {
  // In development, we'll just log the email to console
  // In production, this would call an actual email service

  const timestamp = new Date().toISOString()

  console.log('📧 EMAIL NOTIFICATION SENT:')
  console.log('═'.repeat(50))
  console.log(`To: ${emailData.to}`)
  console.log(`Subject: ${emailData.subject}`)
  console.log(`Type: ${emailData.type || 'info'}`)
  console.log(`Time: ${timestamp}`)
  console.log('-'.repeat(50))
  console.log(`Body:\n${emailData.body}`)
  console.log('═'.repeat(50))

  // Store in localStorage for demo purposes (to show in email log)
  const sentEmails = JSON.parse(localStorage.getItem('sentEmails') || '[]')
  sentEmails.unshift({
    id: `email-${Date.now()}`,
    ...emailData,
    sentAt: timestamp,
    status: 'sent'
  })

  // Keep only last 100 emails
  if (sentEmails.length > 100) {
    sentEmails.length = 100
  }

  localStorage.setItem('sentEmails', JSON.stringify(sentEmails))

  // Return success (in production, this would be a Promise)
  return {
    success: true,
    messageId: `msg-${Date.now()}`,
    timestamp
  }
}

/**
 * Get sent emails (for demo/debugging)
 */
export const getSentEmails = (filter = {}) => {
  const sentEmails = JSON.parse(localStorage.getItem('sentEmails') || '[]')

  let filtered = sentEmails

  if (filter.to) {
    filtered = filtered.filter(email => email.to === filter.to)
  }

  if (filter.type) {
    filtered = filtered.filter(email => email.type === filter.type)
  }

  if (filter.limit) {
    filtered = filtered.slice(0, filter.limit)
  }

  return filtered
}

/**
 * Clear sent emails log
 */
export const clearEmailLog = () => {
  localStorage.removeItem('sentEmails')
}

/**
 * Email templates for different notification types
 */
export const EMAIL_TEMPLATES = {
  expenseSubmitted: (expense, submitter) => ({
    subject: `New Expense Submitted - ${submitter.name}`,
    body: `
Hello,

${submitter.name} has submitted a new expense for your approval.

Expense Details:
- Amount: $${expense.totalAmount.toFixed(2)}
- Date: ${new Date(expense.date).toLocaleDateString()}
- Description: ${expense.description}
- Department: ${expense.department}

Please review and approve/reject this expense in the system.

View Expense: [Your App URL]/approve-expenses

Best regards,
Expense Manager System
    `.trim()
  }),

  expenseApproved: (expense, approver, submitter) => ({
    subject: `Expense Approved - $${expense.totalAmount.toFixed(2)}`,
    body: `
Hello ${submitter.name},

Good news! Your expense has been approved.

Expense Details:
- Amount: $${expense.totalAmount.toFixed(2)}
- Date: ${new Date(expense.date).toLocaleDateString()}
- Description: ${expense.description}
- Approved by: ${approver.name}

The expense will be processed for reimbursement.

View Details: [Your App URL]/my-expenses

Best regards,
Expense Manager System
    `.trim()
  }),

  expenseRejected: (expense, approver, submitter, reason) => ({
    subject: `Expense Rejected - $${expense.totalAmount.toFixed(2)}`,
    body: `
Hello ${submitter.name},

Your expense has been rejected by ${approver.name}.

Expense Details:
- Amount: $${expense.totalAmount.toFixed(2)}
- Date: ${new Date(expense.date).toLocaleDateString()}
- Description: ${expense.description}

Reason for Rejection:
${reason}

You may resubmit the expense with corrections if needed.

View Details: [Your App URL]/my-expenses

Best regards,
Expense Manager System
    `.trim()
  }),

  expenseCommented: (expense, commenter, submitter, comment) => ({
    subject: `Comment on Your Expense - ${commenter.name}`,
    body: `
Hello ${submitter.name},

${commenter.name} has added a comment to your expense.

Expense Details:
- Amount: $${expense.totalAmount.toFixed(2)}
- Date: ${new Date(expense.date).toLocaleDateString()}
- Description: ${expense.description}

Comment:
"${comment}"

Please review and respond if necessary.

View Details: [Your App URL]/my-expenses

Best regards,
Expense Manager System
    `.trim()
  }),

  financeApprovalRequired: (expense, submitter) => ({
    subject: `Finance Approval Required - $${expense.totalAmount.toFixed(2)}`,
    body: `
Hello,

An expense has been approved by the manager and now requires finance approval.

Expense Details:
- Amount: $${expense.totalAmount.toFixed(2)}
- Date: ${new Date(expense.date).toLocaleDateString()}
- Description: ${expense.description}
- Submitted by: ${submitter.name}
- Department: ${expense.department}

Please review and approve/reject this expense.

View Expense: [Your App URL]/approve-expenses

Best regards,
Expense Manager System
    `.trim()
  })
}

/**
 * Send templated email
 */
export const sendTemplatedEmail = (template, data, recipient) => {
  const emailTemplate = EMAIL_TEMPLATES[template]

  if (!emailTemplate) {
    console.error(`Email template "${template}" not found`)
    return { success: false, error: 'Template not found' }
  }

  const { subject, body } = emailTemplate(...Object.values(data))

  return sendEmail({
    to: recipient,
    subject,
    body,
    type: template.includes('Approved') ? 'success' :
          template.includes('Rejected') ? 'error' :
          template.includes('Comment') ? 'warning' : 'info'
  })
}
