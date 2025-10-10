import { useContext } from 'react'
import { ExpenseSubmissionContext } from '../context/ExpenseSubmissionContext'

export function useExpenseSubmission() {
  const context = useContext(ExpenseSubmissionContext)

  if (!context) {
    throw new Error('useExpenseSubmission must be used within ExpenseSubmissionProvider')
  }

  return context
}
