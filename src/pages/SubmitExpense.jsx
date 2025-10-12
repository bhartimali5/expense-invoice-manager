import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useExpenseSubmission } from '../hooks/useExpenseSubmission'
import { useCurrency } from '../hooks/useCurrency'
import { useNotifications } from '../hooks/useNotifications'
import FileUpload from '../components/FileUpload'
import CostCategorySplitter from '../components/CostCategorySplitter'
import Tooltip from '../components/Tooltip'
import { SUPPORTED_CURRENCIES, getCurrencySymbol } from '../utils/currencies'
import { formatCurrency } from '../utils/currencyFormatter'

function SubmitExpense() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { submitExpense, saveDraft } = useExpenseSubmission()
  const { convertCurrency, getExchangeRate, baseCurrency } = useCurrency()
  const { notifyExpenseSubmitted } = useNotifications()

  const [formData, setFormData] = useState({
    documentType: 'expense',
    date: new Date().toISOString().split('T')[0],
    vendor: '',
    currency: 'USD',
    totalAmount: '',
    description: '',
    files: [],
    costSegments: [],
    enableSplitting: false
  })

  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validateForm = () => {
    const newErrors = {}

    if (!formData.date) {
      newErrors.date = 'Date is required'
    }

    if (!formData.vendor || formData.vendor.trim().length < 2) {
      newErrors.vendor = 'Vendor/supplier name is required (minimum 2 characters)'
    }

    if (!formData.totalAmount || parseFloat(formData.totalAmount) <= 0) {
      newErrors.totalAmount = 'Amount must be greater than 0'
    }

    if (!formData.description || formData.description.trim().length < 10) {
      newErrors.description = 'Description is required (minimum 10 characters)'
    }

    if (formData.files.length === 0) {
      newErrors.files = 'At least one document attachment is required'
    }

    // Validate cost segments if splitting is enabled
    if (formData.enableSplitting) {
      const totalAllocated = formData.costSegments.reduce(
        (sum, seg) => sum + (parseFloat(seg.amount) || 0),
        0
      )
      const difference = Math.abs(parseFloat(formData.totalAmount) - totalAllocated)

      if (difference > 0.01) {
        newErrors.costSegments = 'Cost category amounts must equal the total amount'
      }

      if (formData.costSegments.length === 0) {
        newErrors.costSegments = 'At least one cost category is required when splitting is enabled'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }))
    }
  }

  const handleFilesChange = (files) => {
    setFormData(prev => ({ ...prev, files }))
    if (errors.files) {
      setErrors(prev => ({ ...prev, files: null }))
    }
  }

  const handleCostSegmentsChange = (segments) => {
    setFormData(prev => ({ ...prev, costSegments: segments }))
    if (errors.costSegments) {
      setErrors(prev => ({ ...prev, costSegments: null }))
    }
  }

  const handleToggleSplitting = (e) => {
    const enabled = e.target.checked
    setFormData(prev => ({
      ...prev,
      enableSplitting: enabled,
      costSegments: enabled ? prev.costSegments : []
    }))
  }

  const handleSaveDraft = () => {
    try {
      const draft = saveDraft(formData)
      setMessage({ type: 'success', text: 'Draft saved successfully!' })
      setTimeout(() => setMessage(null), 3000)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateForm()) {
      setMessage({ type: 'error', text: 'Please fix the errors before submitting' })
      setTimeout(() => setMessage(null), 3000)
      return
    }

    setIsSubmitting(true)

    try {
      const originalAmount = parseFloat(formData.totalAmount)
      const baseAmount = convertCurrency(originalAmount, formData.currency, baseCurrency)
      const exchangeRate = getExchangeRate(formData.currency)

      // Prepare expense data with currency information
      const expenseData = {
        documentType: formData.documentType,
        date: formData.date,
        vendor: formData.vendor.trim(),
        // Currency fields
        originalCurrency: formData.currency,
        originalAmount: originalAmount,
        baseCurrency: baseCurrency,
        baseAmount: baseAmount,
        exchangeRate: exchangeRate,
        conversionDate: new Date().toISOString(),
        // Keep totalAmount for backwards compatibility
        totalAmount: baseAmount,
        description: formData.description.trim(),
        attachments: formData.files,
        costSegments: formData.enableSplitting
          ? formData.costSegments.map(seg => ({
              ...seg,
              originalAmount: seg.amount,
              baseAmount: convertCurrency(seg.amount, formData.currency, baseCurrency)
            }))
          : [{
              id: `segment-${Date.now()}`,
              categoryId: 'other',
              categoryName: 'Other',
              amount: baseAmount,
              originalAmount: originalAmount,
              baseAmount: baseAmount,
              percentage: 100,
              description: formData.description.trim()
            }]
      }

      const submittedExpense = submitExpense(expenseData, (expense, submitter, approvers) => {
        notifyExpenseSubmitted(expense, submitter, approvers)
      })

      setMessage({ type: 'success', text: 'Expense submitted successfully!' })

      // Reset form
      setTimeout(() => {
        navigate('/dashboard')
      }, 1500)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setIsSubmitting(false)
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      navigate('/dashboard')
    }
  }

  return (
    <div className="submit-expense">
      <div className="page-header">
        <div>
          <h1>Submit Expense/Invoice</h1>
          <p className="page-subtitle">
            Record a new expense or invoice for processing by the finance team
          </p>
        </div>
        <button
          onClick={handleCancel}
          className="btn-secondary"
          disabled={isSubmitting}
        >
          Cancel
        </button>
      </div>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="expense-info-card">
        <div className="info-icon">ℹ️</div>
        <div className="info-content">
          <strong>Key Terms Explained</strong>
          <ul className="terms-list">
            <li>
              <strong>Invoice:</strong> A bill from a vendor/supplier for goods or services they provided (e.g., a contractor's bill for work completed).
            </li>
            <li>
              <strong>Expense:</strong> Any other business cost you paid that may need reimbursement or payment (e.g., travel, meals, supplies).
            </li>
            <li>
              <strong>Currency:</strong> Select the currency you used for the expense. The system automatically converts foreign currencies to USD for consistent reporting.
            </li>
            <li>
              <strong>Segment:</strong> A way to split one expense across multiple budget categories. For example, a $100 conference expense might be 60% Travel ($60) and 40% Meals ($40).
            </li>
          </ul>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="expense-form">
        {/* Document Type */}
        <div className="form-section">
          <h3>Document Type</h3>
          <div className="document-type-selector">
            <label className={`type-option ${formData.documentType === 'expense' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="documentType"
                value="expense"
                checked={formData.documentType === 'expense'}
                onChange={(e) => handleInputChange('documentType', e.target.value)}
              />
              <div className="type-content">
                <span className="type-icon">💳</span>
                <span className="type-name">Expense</span>
                <span className="type-description">General business expense or reimbursement</span>
              </div>
            </label>

            <label className={`type-option ${formData.documentType === 'invoice' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="documentType"
                value="invoice"
                checked={formData.documentType === 'invoice'}
                onChange={(e) => handleInputChange('documentType', e.target.value)}
              />
              <div className="type-content">
                <span className="type-icon">📄</span>
                <span className="type-name">Invoice</span>
                <span className="type-description">Vendor bill for goods or services</span>
              </div>
            </label>
          </div>
        </div>

        {/* Basic Information */}
        <div className="form-section">
          <h3>Basic Information</h3>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="date">
                Date <span className="required">*</span>{' '}
                <Tooltip
                  text="The date the expense occurred or the invoice was received."
                  position="right"
                >
                  <span className="help-icon-small">?</span>
                </Tooltip>
              </label>
              <input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => handleInputChange('date', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className={errors.date ? 'error' : ''}
              />
              {errors.date && <span className="error-message">{errors.date}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="vendor">
                Vendor/Supplier Name <span className="required">*</span>{' '}
                <Tooltip
                  text="The company or person you paid or who sent the invoice (e.g., Acme Corp, John's Consulting)."
                  position="right"
                >
                  <span className="help-icon-small">?</span>
                </Tooltip>
              </label>
              <input
                id="vendor"
                type="text"
                value={formData.vendor}
                onChange={(e) => handleInputChange('vendor', e.target.value)}
                placeholder="Enter vendor or supplier name..."
                className={errors.vendor ? 'error' : ''}
              />
              {errors.vendor && <span className="error-message">{errors.vendor}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="currency">
                Currency <span className="required">*</span>{' '}
                <Tooltip
                  text="Select the currency in which you made this expense. The system will convert it to USD for reporting."
                  position="right"
                >
                  <span className="help-icon-small">?</span>
                </Tooltip>
              </label>
              <select
                id="currency"
                value={formData.currency}
                onChange={(e) => handleInputChange('currency', e.target.value)}
                className={errors.currency ? 'error' : ''}
              >
                {SUPPORTED_CURRENCIES.map(curr => (
                  <option key={curr.code} value={curr.code}>
                    {curr.symbol} {curr.code} - {curr.name}
                  </option>
                ))}
              </select>
              {errors.currency && <span className="error-message">{errors.currency}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="totalAmount">
                Total Amount ({getCurrencySymbol(formData.currency)}) <span className="required">*</span>{' '}
                <Tooltip
                  text="The complete amount including all taxes and fees. This is the total you paid or will pay."
                  position="right"
                >
                  <span className="help-icon-small">?</span>
                </Tooltip>
              </label>
              <input
                id="totalAmount"
                type="number"
                min="0"
                step="0.01"
                value={formData.totalAmount}
                onChange={(e) => handleInputChange('totalAmount', e.target.value)}
                placeholder="0.00"
                className={errors.totalAmount ? 'error' : ''}
              />
              {errors.totalAmount && <span className="error-message">{errors.totalAmount}</span>}
              {formData.totalAmount && formData.currency !== baseCurrency && (
                <div className="currency-preview">
                  ≈ {formatCurrency(
                    convertCurrency(parseFloat(formData.totalAmount), formData.currency, baseCurrency),
                    baseCurrency
                  )} {baseCurrency}
                  <span className="exchange-rate-info">
                    {' '}(Rate: 1 {formData.currency} = {getExchangeRate(formData.currency).toFixed(4)} {baseCurrency})
                  </span>
                </div>
              )}
            </div>

            <div className="form-field full-width">
              <label htmlFor="description">
                Description/Purpose <span className="required">*</span>{' '}
                <Tooltip
                  text="Explain what this expense was for and why it was necessary for business (minimum 10 characters)."
                  position="right"
                >
                  <span className="help-icon-small">?</span>
                </Tooltip>
              </label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Describe the purpose of this expense (minimum 10 characters)..."
                rows="4"
                className={errors.description ? 'error' : ''}
              />
              {errors.description && <span className="error-message">{errors.description}</span>}
              <span className="char-count">{formData.description.length} characters</span>
            </div>
          </div>
        </div>

        {/* Document Attachments */}
        <div className="form-section">
          <h3>
            Document Attachments <span className="required">*</span>{' '}
            <Tooltip
              text="Upload the receipt, invoice, or proof of payment. Accepted formats: PDF, images (PNG, JPG), Excel files."
              position="right"
            >
              <span className="help-icon">ℹ️</span>
            </Tooltip>
          </h3>
          <p className="section-description">
            Upload receipts, invoices, or supporting documents (Max 5 files, 10MB each)
          </p>
          <FileUpload
            files={formData.files}
            onChange={handleFilesChange}
            maxFiles={5}
          />
          {errors.files && <span className="error-message">{errors.files}</span>}
        </div>

        {/* Cost Category Breakdown */}
        <div className="form-section">
          <div className="section-header-with-toggle">
            <div>
              <h3>Cost Category Breakdown</h3>
              <p className="section-description">
                Optionally split this expense across multiple cost categories for detailed tracking
              </p>
            </div>
            <label className="toggle-switch-label">
              <input
                type="checkbox"
                checked={formData.enableSplitting}
                onChange={handleToggleSplitting}
              />
              <span className="toggle-switch-slider"></span>
              <span className="toggle-label-text">
                {formData.enableSplitting ? 'Enabled' : 'Disabled'}
              </span>
            </label>
          </div>

          {formData.enableSplitting && (
            <CostCategorySplitter
              totalAmount={parseFloat(formData.totalAmount) || 0}
              segments={formData.costSegments}
              onChange={handleCostSegmentsChange}
              enableSplitting={formData.enableSplitting}
            />
          )}
          {errors.costSegments && <span className="error-message">{errors.costSegments}</span>}
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="button"
            onClick={handleSaveDraft}
            className="btn-outline"
            disabled={isSubmitting}
          >
            Save as Draft
          </button>
          <div className="primary-actions">
            <button
              type="button"
              onClick={handleCancel}
              className="btn-secondary"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Expense'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

export default SubmitExpense
