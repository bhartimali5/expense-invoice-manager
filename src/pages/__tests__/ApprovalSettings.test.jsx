import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { BrowserRouter } from 'react-router-dom'
import ApprovalSettings from '../ApprovalSettings'
import { useAuth } from '../../hooks/useAuth'
import { useExpenseSubmission } from '../../hooks/useExpenseSubmission'
import { useCurrency } from '../../hooks/useCurrency'
import { DEFAULT_APPROVAL_CONFIG } from '../../utils/approvalWorkflow'

// Mock the hooks
vi.mock('../../hooks/useAuth')
vi.mock('../../hooks/useExpenseSubmission')
vi.mock('../../hooks/useCurrency')

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate
  }
})

describe('ApprovalSettings', () => {
  const mockAdminUser = {
    id: 'admin1',
    name: 'Admin User',
    email: 'admin@test.com',
    role: 'Admin',
    department: 'Admin'
  }

  const mockNonAdminUser = {
    id: 'user1',
    name: 'Regular User',
    email: 'user@test.com',
    role: 'Employee',
    department: 'Engineering'
  }

  const mockGetApprovalConfig = vi.fn()
  const mockUpdateApprovalConfig = vi.fn()

  beforeEach(() => {
    useAuth.mockReturnValue({ user: mockAdminUser })
    useExpenseSubmission.mockReturnValue({
      getApprovalConfig: mockGetApprovalConfig,
      updateApprovalConfig: mockUpdateApprovalConfig
    })
    useCurrency.mockReturnValue({
      baseCurrency: 'USD'
    })
    mockGetApprovalConfig.mockReturnValue({ ...DEFAULT_APPROVAL_CONFIG })
    vi.clearAllMocks()
  })

  const renderComponent = () => {
    return render(
      <BrowserRouter>
        <ApprovalSettings />
      </BrowserRouter>
    )
  }

  describe('Access Control', () => {
    it('should render for Admin users', () => {
      renderComponent()

      expect(screen.getByText('Approval Workflow Settings')).toBeInTheDocument()
    })

    it('should redirect non-Admin users', () => {
      useAuth.mockReturnValue({ user: mockNonAdminUser })

      renderComponent()

      waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
      })
    })

    it('should handle null user', () => {
      useAuth.mockReturnValue({ user: null })

      expect(() => renderComponent()).not.toThrow()
    })
  })

  describe('Loading Configuration', () => {
    it('should load existing configuration on mount', async () => {
      renderComponent()

      await waitFor(() => {
        expect(mockGetApprovalConfig).toHaveBeenCalled()
      })
    })

    it('should show loading state when config is null', () => {
      mockGetApprovalConfig.mockReturnValue(null)

      renderComponent()

      expect(screen.getByText('Loading settings...')).toBeInTheDocument()
    })

    it('should display current configuration values', async () => {
      const customConfig = {
        ...DEFAULT_APPROVAL_CONFIG,
        financeApprovalThreshold: 2000
      }
      mockGetApprovalConfig.mockReturnValue(customConfig)

      renderComponent()

      await waitFor(() => {
        const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
        expect(thresholdInput.value).toBe('2000')
      })
    })
  })

  describe('Manager Approval Settings', () => {
    it('should display manager approval section', () => {
      renderComponent()

      expect(screen.getByText('Manager Approval')).toBeInTheDocument()
      expect(screen.getByText('Require Manager Approval')).toBeInTheDocument()
    })

    it('should toggle manager approval requirement', async () => {
      renderComponent()

      const checkbox = screen.getByRole('checkbox', { name: /Require Manager Approval/i })
      expect(checkbox).toBeChecked()

      fireEvent.click(checkbox)

      await waitFor(() => {
        expect(checkbox).not.toBeChecked()
      })
    })

    it('should show warning when manager approval is disabled', async () => {
      renderComponent()

      const checkbox = screen.getByRole('checkbox', { name: /Require Manager Approval/i })
      fireEvent.click(checkbox)

      await waitFor(() => {
        expect(screen.getByText(/Warning:/)).toBeInTheDocument()
        expect(screen.getByText(/Disabling manager approval/)).toBeInTheDocument()
      })
    })
  })

  describe('Finance Approval Settings', () => {
    it('should display finance approval section', () => {
      renderComponent()

      expect(screen.getByText('Finance Approval')).toBeInTheDocument()
      expect(screen.getByText('Require Finance Approval')).toBeInTheDocument()
    })

    it('should toggle finance approval requirement', async () => {
      renderComponent()

      const checkbox = screen.getByRole('checkbox', { name: /Require Finance Approval/i })
      expect(checkbox).toBeChecked()

      fireEvent.click(checkbox)

      await waitFor(() => {
        expect(checkbox).not.toBeChecked()
      })
    })

    it('should show threshold input when finance approval is enabled', () => {
      renderComponent()

      expect(screen.getByText('Finance Approval Threshold')).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/e.g., 1000/)).toBeInTheDocument()
    })

    it('should update finance approval threshold', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      await waitFor(() => {
        expect(thresholdInput.value).toBe('2000')
      })
    })

    it('should show preview when threshold is set', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '1500' } })

      await waitFor(() => {
        expect(screen.getByText(/\$1,500\.00 and above/)).toBeInTheDocument()
      })
    })

    it('should hide threshold input when finance approval is disabled', async () => {
      renderComponent()

      const checkbox = screen.getByRole('checkbox', { name: /Require Finance Approval/i })
      fireEvent.click(checkbox)

      await waitFor(() => {
        expect(screen.queryByText('Finance Approval Threshold')).not.toBeInTheDocument()
      })
    })
  })

  describe('Auto-Approval Settings', () => {
    it('should display auto-approval section', () => {
      renderComponent()

      expect(screen.getByText('Auto-Approval')).toBeInTheDocument()
      expect(screen.getByText(/Auto-Approve Below/)).toBeInTheDocument()
    })

    it('should update auto-approve threshold', async () => {
      renderComponent()

      const autoApproveInput = screen.getByPlaceholderText(/e.g., 50/)
      fireEvent.change(autoApproveInput, { target: { value: '100' } })

      await waitFor(() => {
        expect(autoApproveInput.value).toBe('100')
      })
    })

    it('should show info message when auto-approve is enabled', async () => {
      renderComponent()

      const autoApproveInput = screen.getByPlaceholderText(/e.g., 50/)
      fireEvent.change(autoApproveInput, { target: { value: '50' } })

      await waitFor(() => {
        expect(screen.getByText(/Auto-approved expenses will still be visible/)).toBeInTheDocument()
      })
    })

    it('should allow empty auto-approve value', async () => {
      renderComponent()

      const autoApproveInput = screen.getByPlaceholderText(/e.g., 50/)
      fireEvent.change(autoApproveInput, { target: { value: '' } })

      await waitFor(() => {
        expect(autoApproveInput.value).toBe('')
      })
    })
  })

  describe('Approval Flow Diagram', () => {
    it('should display approval flow section', () => {
      renderComponent()

      expect(screen.getByText('Current Approval Flow')).toBeInTheDocument()
    })

    it('should show expense submitted step', () => {
      renderComponent()

      expect(screen.getByText('Expense Submitted')).toBeInTheDocument()
    })

    it('should show manager approval step when enabled', () => {
      renderComponent()

      expect(screen.getByText('Manager Approval')).toBeInTheDocument()
    })

    it('should show finance approval step when enabled', () => {
      renderComponent()

      expect(screen.getByText('Finance Approval')).toBeInTheDocument()
    })

    it('should show approved final step', () => {
      renderComponent()

      expect(screen.getByText(/^Approved$/)).toBeInTheDocument()
    })

    it('should update flow diagram when manager approval is disabled', async () => {
      renderComponent()

      const checkbox = screen.getByRole('checkbox', { name: /Require Manager Approval/i })
      fireEvent.click(checkbox)

      await waitFor(() => {
        expect(screen.getByText(/Manager approval is disabled/)).toBeInTheDocument()
      })
    })

    it('should show auto-approve decision in flow when enabled', async () => {
      renderComponent()

      const autoApproveInput = screen.getByPlaceholderText(/e.g., 50/)
      fireEvent.change(autoApproveInput, { target: { value: '50' } })

      await waitFor(() => {
        expect(screen.getByText(/less than \$50\.00/)).toBeInTheDocument()
      })
    })
  })

  describe('Save Settings', () => {
    it('should enable save button when changes are made', async () => {
      renderComponent()

      const saveButton = screen.getByRole('button', { name: /Save Settings/i })
      expect(saveButton).toBeDisabled()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      await waitFor(() => {
        expect(saveButton).not.toBeDisabled()
      })
    })

    it('should save configuration when save button is clicked', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      const saveButton = screen.getByRole('button', { name: /Save Settings/i })
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(mockUpdateApprovalConfig).toHaveBeenCalledWith(
          expect.objectContaining({
            financeApprovalThreshold: 2000
          })
        )
      })
    })

    it('should show success message after saving', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      const saveButton = screen.getByRole('button', { name: /Save Settings/i })
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(screen.getByText(/Approval settings saved successfully/)).toBeInTheDocument()
      })
    })

    it('should disable save button after successful save', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      const saveButton = screen.getByRole('button', { name: /Save Settings/i })
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(saveButton).toBeDisabled()
      })
    })

    it('should validate that finance threshold is set when finance approval is required', async () => {
      mockGetApprovalConfig.mockReturnValue({
        ...DEFAULT_APPROVAL_CONFIG,
        financeApprovalThreshold: null
      })

      renderComponent()

      const saveButton = screen.getByRole('button', { name: /Save Settings/i })

      // Trigger a change to enable save
      const checkbox = screen.getByRole('checkbox', { name: /Require Manager Approval/i })
      fireEvent.click(checkbox)

      await waitFor(() => {
        expect(saveButton).not.toBeDisabled()
      })

      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(screen.getByText(/Please set a finance approval threshold/)).toBeInTheDocument()
      })
    })

    it('should validate that auto-approve threshold is positive', async () => {
      renderComponent()

      const autoApproveInput = screen.getByPlaceholderText(/e.g., 50/)
      fireEvent.change(autoApproveInput, { target: { value: '-10' } })

      const saveButton = screen.getByRole('button', { name: /Save Settings/i })
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(screen.getByText(/must be a positive number/)).toBeInTheDocument()
      })
    })
  })

  describe('Reset Settings', () => {
    it('should enable reset button when changes are made', async () => {
      renderComponent()

      const resetButton = screen.getByRole('button', { name: /Reset Changes/i })
      expect(resetButton).toBeDisabled()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      await waitFor(() => {
        expect(resetButton).not.toBeDisabled()
      })
    })

    it('should reset configuration when reset button is clicked', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      // Mock window.confirm
      window.confirm = jest.fn(() => true)

      const resetButton = screen.getByRole('button', { name: /Reset Changes/i })
      fireEvent.click(resetButton)

      await waitFor(() => {
        expect(thresholdInput.value).toBe('1000')
      })
    })

    it('should not reset if user cancels confirmation', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      window.confirm = jest.fn(() => false)

      const resetButton = screen.getByRole('button', { name: /Reset Changes/i })
      fireEvent.click(resetButton)

      await waitFor(() => {
        expect(thresholdInput.value).toBe('2000')
      })
    })
  })

  describe('Unsaved Changes Notice', () => {
    it('should show unsaved changes notice when there are changes', async () => {
      renderComponent()

      expect(screen.queryByText(/You have unsaved changes/)).not.toBeInTheDocument()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      await waitFor(() => {
        expect(screen.getByText(/You have unsaved changes/)).toBeInTheDocument()
      })
    })

    it('should hide unsaved changes notice after saving', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      await waitFor(() => {
        expect(screen.getByText(/You have unsaved changes/)).toBeInTheDocument()
      })

      const saveButton = screen.getByRole('button', { name: /Save Settings/i })
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(screen.queryByText(/You have unsaved changes/)).not.toBeInTheDocument()
      })
    })
  })

  describe('Navigation', () => {
    it('should have back to dashboard button', () => {
      renderComponent()

      const backButton = screen.getByRole('button', { name: /Back to Dashboard/i })
      expect(backButton).toBeInTheDocument()
    })

    it('should navigate to dashboard when back button is clicked', () => {
      renderComponent()

      const backButton = screen.getByRole('button', { name: /Back to Dashboard/i })
      fireEvent.click(backButton)

      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })
  })

  describe('Error Handling', () => {
    it('should handle save error gracefully', async () => {
      mockUpdateApprovalConfig.mockImplementation(() => {
        throw new Error('Failed to save')
      })

      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '2000' } })

      const saveButton = screen.getByRole('button', { name: /Save Settings/i })
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(screen.getByText(/Failed to save/)).toBeInTheDocument()
      })
    })
  })

  describe('Edge Cases', () => {
    it('should handle zero threshold value', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '0' } })

      await waitFor(() => {
        expect(thresholdInput.value).toBe('0')
      })
    })

    it('should handle very large threshold values', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '1000000' } })

      await waitFor(() => {
        expect(screen.getByText(/\$1,000,000\.00 and above/)).toBeInTheDocument()
      })
    })

    it('should handle decimal threshold values', async () => {
      renderComponent()

      const thresholdInput = screen.getByPlaceholderText(/e.g., 1000/)
      fireEvent.change(thresholdInput, { target: { value: '1500.50' } })

      await waitFor(() => {
        expect(thresholdInput.value).toBe('1500.50')
      })
    })
  })

  describe('Currency Display', () => {
    it('should display currency symbol in threshold inputs', () => {
      renderComponent()

      expect(screen.getAllByText('USD')).toHaveLength(3) // Appears in multiple places
    })

    it('should use base currency from context', () => {
      useCurrency.mockReturnValue({
        baseCurrency: 'EUR'
      })

      renderComponent()

      expect(screen.getAllByText('EUR').length).toBeGreaterThan(0)
    })
  })
})
