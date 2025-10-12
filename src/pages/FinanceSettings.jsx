import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { usePermissions } from '../hooks/usePermissions'
import { useCurrency } from '../hooks/useCurrency'
import { SUPPORTED_CURRENCIES } from '../utils/currencies'

// Mock finance settings data
const INITIAL_SETTINGS = {
  expenseCategories: [
    { id: 1, name: 'Travel', active: true },
    { id: 2, name: 'Meals', active: true },
    { id: 3, name: 'Office Supplies', active: true },
    { id: 4, name: 'Software', active: true },
    { id: 5, name: 'Equipment', active: true },
    { id: 6, name: 'Training', active: true }
  ],
  approvalThresholds: {
    autoApprove: 100,
    managerApproval: 1000,
    financeApproval: 5000
  },
  policies: {
    requireReceipts: true,
    allowAdvancePayments: false,
    maxReceiptAgeDays: 30,
    reimbursementPeriodDays: 14
  }
}

function FinanceSettings() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const permissions = usePermissions()
  const { exchangeRates, updateExchangeRate, getExchangeRate, baseCurrency, lastUpdated } = useCurrency()
  const [settings, setSettings] = useState(INITIAL_SETTINGS)
  const [message, setMessage] = useState(null)
  const [localRates, setLocalRates] = useState({})

  // Initialize local rates from context on mount
  useEffect(() => {
    setLocalRates(exchangeRates)
  }, [exchangeRates])

  const handleExchangeRateChange = (currencyCode, value) => {
    const rate = parseFloat(value)
    if (!isNaN(rate) && rate > 0) {
      setLocalRates(prev => ({
        ...prev,
        [currencyCode]: rate
      }))
    }
  }

  const handleSaveExchangeRates = () => {
    try {
      // Update all modified exchange rates
      Object.keys(localRates).forEach(currencyCode => {
        if (currencyCode !== baseCurrency && localRates[currencyCode] !== exchangeRates[currencyCode]) {
          updateExchangeRate(currencyCode, localRates[currencyCode])
        }
      })
      setMessage({ type: 'success', text: 'Exchange rates updated successfully!' })
      setTimeout(() => setMessage(null), 3000)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleResetExchangeRates = () => {
    setLocalRates(exchangeRates)
    setMessage({ type: 'success', text: 'Exchange rates reset!' })
    setTimeout(() => setMessage(null), 3000)
  }

  const formatLastUpdated = (currencyCode) => {
    const timestamp = lastUpdated[currencyCode]
    if (!timestamp) return 'Never updated'

    const date = new Date(timestamp)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleCategoryToggle = (categoryId) => {
    setSettings(prev => ({
      ...prev,
      expenseCategories: prev.expenseCategories.map(cat =>
        cat.id === categoryId ? { ...cat, active: !cat.active } : cat
      )
    }))
  }

  const handleThresholdChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      approvalThresholds: {
        ...prev.approvalThresholds,
        [field]: parseFloat(value) || 0
      }
    }))
  }

  const handlePolicyToggle = (field) => {
    setSettings(prev => ({
      ...prev,
      policies: {
        ...prev.policies,
        [field]: !prev.policies[field]
      }
    }))
  }

  const handlePolicyValueChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      policies: {
        ...prev.policies,
        [field]: parseInt(value) || 0
      }
    }))
  }

  const handleSave = () => {
    // In real app, this would save to backend/localStorage
    setMessage({ type: 'success', text: 'Settings saved successfully!' })
    setTimeout(() => setMessage(null), 3000)
  }

  const handleReset = () => {
    setSettings(INITIAL_SETTINGS)
    setMessage({ type: 'success', text: 'Settings reset to defaults!' })
    setTimeout(() => setMessage(null), 3000)
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <div className="finance-settings">
      <div className="page-header">
        <div>
          <h1>Finance Settings</h1>
          <p className="page-subtitle">
            Configure expense policies, categories, and approval thresholds
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="btn-secondary"
        >
          Back to Dashboard
        </button>
      </div>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="permission-info">
        <div className="info-card warning">
          <h3>🔒 Restricted Access</h3>
          <p>
            <strong>Your Role:</strong> <span className={`role-badge role-${user?.role?.toLowerCase()}`}>{user?.role}</span>
          </p>
          <p className="permission-note">
            {permissions.isFinance && '✓ You have permission to modify finance settings.'}
            {permissions.isAdmin && '✓ As Admin, you have full access to all settings.'}
          </p>
        </div>
      </div>

      <div className="settings-container">
        {/* Exchange Rates Section */}
        <div className="settings-section">
          <div className="section-header">
            <h3>Currency Exchange Rates</h3>
            <p className="section-description">
              Manage exchange rates for multi-currency expense submissions. All rates are relative to {baseCurrency}.
            </p>
          </div>
          <div className="exchange-rates-grid">
            {SUPPORTED_CURRENCIES
              .filter(curr => curr.code !== baseCurrency)
              .map(currency => (
                <div key={currency.code} className="exchange-rate-item">
                  <div className="currency-header">
                    <div className="currency-info">
                      <span className="currency-symbol-large">{currency.symbol}</span>
                      <div className="currency-details">
                        <span className="currency-code">{currency.code}</span>
                        <span className="currency-name">{currency.name}</span>
                      </div>
                    </div>
                  </div>
                  <div className="rate-input-group">
                    <div className="rate-label">1 {currency.code} =</div>
                    <input
                      type="number"
                      className="rate-input"
                      value={localRates[currency.code] || ''}
                      onChange={(e) => handleExchangeRateChange(currency.code, e.target.value)}
                      min="0"
                      step="0.0001"
                      placeholder="0.0000"
                    />
                    <div className="rate-currency">{baseCurrency}</div>
                  </div>
                  <div className="last-updated">
                    Last updated: {formatLastUpdated(currency.code)}
                  </div>
                </div>
              ))}
          </div>
          <div className="exchange-rate-actions">
            <button onClick={handleSaveExchangeRates} className="btn-primary">
              Save Exchange Rates
            </button>
            <button onClick={handleResetExchangeRates} className="btn-secondary">
              Reset Changes
            </button>
          </div>
          <div className="info-card">
            <h4>📌 Important Notes</h4>
            <ul>
              <li>Exchange rates are used to convert foreign currency expenses to {baseCurrency} for consistent reporting.</li>
              <li>Rates should be updated regularly to reflect current market conditions.</li>
              <li>All historical expenses retain their original conversion rates.</li>
              <li>Changes to exchange rates only affect new expense submissions.</li>
            </ul>
          </div>
        </div>

        {/* Expense Categories Section */}
        <div className="settings-section">
          <div className="section-header">
            <h3>Expense Categories</h3>
            <p className="section-description">
              Enable or disable expense categories for submission
            </p>
          </div>
          <div className="categories-grid">
            {settings.expenseCategories.map(category => (
              <div key={category.id} className="category-item">
                <div className="category-info">
                  <span className={`category-badge ${category.active ? 'active' : 'inactive'}`}>
                    {category.name}
                  </span>
                </div>
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={category.active}
                    onChange={() => handleCategoryToggle(category.id)}
                  />
                  <span className="toggle-slider"></span>
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Approval Thresholds Section */}
        <div className="settings-section">
          <div className="section-header">
            <h3>Approval Thresholds</h3>
            <p className="section-description">
              Set monetary limits for different approval levels
            </p>
          </div>
          <div className="thresholds-container">
            <div className="threshold-item">
              <label>Auto-Approve (no approval needed)</label>
              <div className="threshold-input-group">
                <span className="currency-symbol">$</span>
                <input
                  type="number"
                  value={settings.approvalThresholds.autoApprove}
                  onChange={(e) => handleThresholdChange('autoApprove', e.target.value)}
                  min="0"
                  step="10"
                />
                <span className="threshold-description">and below</span>
              </div>
            </div>

            <div className="threshold-item">
              <label>Manager Approval Required</label>
              <div className="threshold-input-group">
                <span className="currency-symbol">$</span>
                <input
                  type="number"
                  value={settings.approvalThresholds.managerApproval}
                  onChange={(e) => handleThresholdChange('managerApproval', e.target.value)}
                  min="0"
                  step="100"
                />
                <span className="threshold-description">and below</span>
              </div>
            </div>

            <div className="threshold-item">
              <label>Finance Approval Required</label>
              <div className="threshold-input-group">
                <span className="currency-symbol">$</span>
                <input
                  type="number"
                  value={settings.approvalThresholds.financeApproval}
                  onChange={(e) => handleThresholdChange('financeApproval', e.target.value)}
                  min="0"
                  step="500"
                />
                <span className="threshold-description">and above</span>
              </div>
            </div>
          </div>

          <div className="threshold-summary">
            <h4>Current Thresholds:</h4>
            <ul>
              <li>{formatCurrency(0)} - {formatCurrency(settings.approvalThresholds.autoApprove)}: Auto-approved</li>
              <li>{formatCurrency(settings.approvalThresholds.autoApprove + 1)} - {formatCurrency(settings.approvalThresholds.managerApproval)}: Manager approval</li>
              <li>{formatCurrency(settings.approvalThresholds.managerApproval + 1)} - {formatCurrency(settings.approvalThresholds.financeApproval)}: Finance approval</li>
              <li>{formatCurrency(settings.approvalThresholds.financeApproval + 1)}+: Senior Finance approval</li>
            </ul>
          </div>
        </div>

        {/* Expense Policies Section */}
        <div className="settings-section">
          <div className="section-header">
            <h3>Expense Policies</h3>
            <p className="section-description">
              Configure general expense submission policies
            </p>
          </div>
          <div className="policies-container">
            <div className="policy-item">
              <div className="policy-info">
                <label>Require Receipt Attachments</label>
                <p className="policy-description">All expenses must include receipt images</p>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={settings.policies.requireReceipts}
                  onChange={() => handlePolicyToggle('requireReceipts')}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>

            <div className="policy-item">
              <div className="policy-info">
                <label>Allow Advance Payments</label>
                <p className="policy-description">Enable employees to request advance payments</p>
              </div>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={settings.policies.allowAdvancePayments}
                  onChange={() => handlePolicyToggle('allowAdvancePayments')}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>

            <div className="policy-item">
              <div className="policy-info">
                <label>Maximum Receipt Age (days)</label>
                <p className="policy-description">How old can receipts be for submission</p>
              </div>
              <input
                type="number"
                className="policy-number-input"
                value={settings.policies.maxReceiptAgeDays}
                onChange={(e) => handlePolicyValueChange('maxReceiptAgeDays', e.target.value)}
                min="1"
                max="365"
              />
            </div>

            <div className="policy-item">
              <div className="policy-info">
                <label>Reimbursement Period (days)</label>
                <p className="policy-description">Target days to process reimbursements</p>
              </div>
              <input
                type="number"
                className="policy-number-input"
                value={settings.policies.reimbursementPeriodDays}
                onChange={(e) => handlePolicyValueChange('reimbursementPeriodDays', e.target.value)}
                min="1"
                max="90"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="settings-actions">
        <button onClick={handleSave} className="btn-primary">
          Save Settings
        </button>
        <button onClick={handleReset} className="btn-secondary">
          Reset to Defaults
        </button>
      </div>
    </div>
  )
}

export default FinanceSettings
