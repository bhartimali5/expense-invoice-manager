import React, { useState, useEffect } from 'react'
import Tooltip from './Tooltip'

const COST_CATEGORIES = [
  { id: 'travel', name: 'Travel', description: 'Transportation, flights, accommodation' },
  { id: 'meals', name: 'Meals & Entertainment', description: 'Client dinners, team meals' },
  { id: 'supplies', name: 'Office Supplies', description: 'Stationery, equipment' },
  { id: 'software', name: 'Software & Subscriptions', description: 'SaaS, licenses' },
  { id: 'training', name: 'Training & Development', description: 'Courses, conferences' },
  { id: 'marketing', name: 'Marketing & Advertising', description: 'Ads, promotional materials' },
  { id: 'utilities', name: 'Utilities', description: 'Phone, internet, electricity' },
  { id: 'other', name: 'Other', description: 'Miscellaneous expenses' }
]

function CostCategorySplitter({ totalAmount, segments = [], onChange, enableSplitting = false }) {
  const [localSegments, setLocalSegments] = useState(segments)
  const [error, setError] = useState(null)

  useEffect(() => {
    // Initialize with single segment if empty and amount is provided
    if (localSegments.length === 0 && totalAmount > 0 && !enableSplitting) {
      const defaultSegment = {
        id: `segment-${Date.now()}`,
        categoryId: 'other',
        categoryName: 'Other',
        amount: totalAmount,
        percentage: 100,
        description: ''
      }
      setLocalSegments([defaultSegment])
      onChange([defaultSegment])
    }
  }, [totalAmount, enableSplitting])

  useEffect(() => {
    validateSegments()
  }, [localSegments, totalAmount])

  const validateSegments = () => {
    if (localSegments.length === 0) {
      setError(null)
      return true
    }

    const totalAllocated = localSegments.reduce((sum, seg) => sum + (parseFloat(seg.amount) || 0), 0)
    const difference = Math.abs(totalAmount - totalAllocated)

    if (difference > 0.01) { // Allow for floating point rounding
      setError(`Allocated amount ($${totalAllocated.toFixed(2)}) doesn't match total ($${totalAmount.toFixed(2)})`)
      return false
    }

    setError(null)
    return true
  }

  const handleAddSegment = () => {
    const remainingAmount = totalAmount - localSegments.reduce((sum, seg) => sum + (parseFloat(seg.amount) || 0), 0)

    const newSegment = {
      id: `segment-${Date.now()}`,
      categoryId: 'other',
      categoryName: 'Other',
      amount: Math.max(0, remainingAmount),
      percentage: Math.max(0, (remainingAmount / totalAmount) * 100),
      description: ''
    }

    const updated = [...localSegments, newSegment]
    setLocalSegments(updated)
    onChange(updated)
  }

  const handleRemoveSegment = (segmentId) => {
    if (localSegments.length <= 1) {
      setError('At least one cost category is required')
      return
    }

    const updated = localSegments.filter(seg => seg.id !== segmentId)
    setLocalSegments(updated)
    onChange(updated)
  }

  const handleCategoryChange = (segmentId, categoryId) => {
    const category = COST_CATEGORIES.find(c => c.id === categoryId)

    const updated = localSegments.map(seg =>
      seg.id === segmentId
        ? { ...seg, categoryId, categoryName: category.name }
        : seg
    )

    setLocalSegments(updated)
    onChange(updated)
  }

  const handleAmountChange = (segmentId, amount) => {
    const numAmount = parseFloat(amount) || 0
    const percentage = totalAmount > 0 ? (numAmount / totalAmount) * 100 : 0

    const updated = localSegments.map(seg =>
      seg.id === segmentId
        ? { ...seg, amount: numAmount, percentage }
        : seg
    )

    setLocalSegments(updated)
    onChange(updated)
  }

  const handlePercentageChange = (segmentId, percentage) => {
    const numPercentage = parseFloat(percentage) || 0
    const amount = (totalAmount * numPercentage) / 100

    const updated = localSegments.map(seg =>
      seg.id === segmentId
        ? { ...seg, percentage: numPercentage, amount }
        : seg
    )

    setLocalSegments(updated)
    onChange(updated)
  }

  const handleDescriptionChange = (segmentId, description) => {
    const updated = localSegments.map(seg =>
      seg.id === segmentId
        ? { ...seg, description }
        : seg
    )

    setLocalSegments(updated)
    onChange(updated)
  }

  const handleDistributeEvenly = () => {
    if (localSegments.length === 0) return

    const amountPerSegment = totalAmount / localSegments.length
    const percentagePerSegment = 100 / localSegments.length

    const updated = localSegments.map(seg => ({
      ...seg,
      amount: amountPerSegment,
      percentage: percentagePerSegment
    }))

    setLocalSegments(updated)
    onChange(updated)
  }

  const totalAllocated = localSegments.reduce((sum, seg) => sum + (parseFloat(seg.amount) || 0), 0)
  const totalPercentage = localSegments.reduce((sum, seg) => sum + (parseFloat(seg.percentage) || 0), 0)
  const remaining = totalAmount - totalAllocated

  if (!enableSplitting) {
    return null
  }

  return (
    <div className="cost-category-splitter">
      <div className="splitter-header">
        <h3>
          Cost Category Breakdown{' '}
          <Tooltip
            text="A segment is a portion of the total expense allocated to a specific cost category (like Travel, Meals, etc.). Use segments to track how your expense breaks down across different budget categories."
            position="right"
          >
            <span className="help-icon" aria-label="What are segments?">ℹ️</span>
          </Tooltip>
        </h3>
        <p className="splitter-description">
          Split the total amount across multiple line items for detailed tracking by cost category
        </p>
      </div>

      <div className="allocation-summary">
        <div className="summary-item">
          <span className="summary-label">Total Amount:</span>
          <span className="summary-value">${totalAmount.toFixed(2)}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Allocated:</span>
          <span className={`summary-value ${remaining !== 0 ? 'warning' : 'success'}`}>
            ${totalAllocated.toFixed(2)} ({totalPercentage.toFixed(1)}%)
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Remaining:</span>
          <span className={`summary-value ${remaining !== 0 ? 'warning' : 'success'}`}>
            ${remaining.toFixed(2)}
          </span>
        </div>
      </div>

      {error && (
        <div className="splitter-error">
          ⚠️ {error}
        </div>
      )}

      <div className="progress-bar-container">
        <div className="progress-bar">
          {localSegments.map((segment, index) => (
            <div
              key={segment.id}
              className="progress-segment"
              style={{
                width: `${segment.percentage}%`,
                backgroundColor: `hsl(${(index * 360) / 8}, 70%, 60%)`
              }}
              title={`${segment.categoryName}: $${segment.amount.toFixed(2)} (${segment.percentage.toFixed(1)}%)`}
            />
          ))}
        </div>
      </div>

      <div className="segments-list">
        {localSegments.map((segment, index) => (
          <div key={segment.id} className="segment-item">
            <div className="segment-header">
              <span className="segment-number">Line Item {index + 1}</span>
              {localSegments.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveSegment(segment.id)}
                  className="remove-segment-button"
                  aria-label="Remove line item"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="segment-fields">
              <div className="field-group">
                <label>
                  Cost Category{' '}
                  <Tooltip
                    text="Select the budget category this portion of the expense belongs to."
                    position="top"
                  >
                    <span className="help-icon-small">?</span>
                  </Tooltip>
                </label>
                <select
                  value={segment.categoryId}
                  onChange={(e) => handleCategoryChange(segment.id, e.target.value)}
                  className="segment-category-select"
                >
                  {COST_CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <span className="category-description">
                  {COST_CATEGORIES.find(c => c.id === segment.categoryId)?.description}
                </span>
              </div>

              <div className="field-row">
                <div className="field-group">
                  <label>
                    Amount ($){' '}
                    <Tooltip
                      text="Enter the dollar amount for this line item. The percentage will auto-calculate based on the total."
                      position="top"
                    >
                      <span className="help-icon-small">?</span>
                    </Tooltip>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={segment.amount}
                    onChange={(e) => handleAmountChange(segment.id, e.target.value)}
                    className="segment-amount-input"
                    placeholder="0.00"
                  />
                </div>

                <div className="field-group">
                  <label>
                    Percentage (%){' '}
                    <Tooltip
                      text="Enter as percentage of total (0-100%). The dollar amount will auto-calculate."
                      position="top"
                    >
                      <span className="help-icon-small">?</span>
                    </Tooltip>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={segment.percentage.toFixed(1)}
                    onChange={(e) => handlePercentageChange(segment.id, e.target.value)}
                    className="segment-percentage-input"
                    placeholder="0.0"
                  />
                </div>
              </div>

              <div className="field-group">
                <label>
                  Description (Optional){' '}
                  <Tooltip
                    text="Add optional details about what this portion of the expense covers."
                    position="top"
                  >
                    <span className="help-icon-small">?</span>
                  </Tooltip>
                </label>
                <input
                  type="text"
                  value={segment.description}
                  onChange={(e) => handleDescriptionChange(segment.id, e.target.value)}
                  placeholder="e.g., Flight to conference, Hotel for 2 nights..."
                  className="segment-description-input"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="splitter-actions">
        <button
          type="button"
          onClick={handleAddSegment}
          className="btn-secondary"
          disabled={remaining <= 0}
        >
          + Add Category
        </button>
        {localSegments.length > 1 && (
          <button
            type="button"
            onClick={handleDistributeEvenly}
            className="btn-secondary"
          >
            Distribute Evenly
          </button>
        )}
      </div>
    </div>
  )
}

export default CostCategorySplitter
