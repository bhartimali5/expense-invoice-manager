import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useExpenseSubmission } from '../hooks/useExpenseSubmission'
import { useCurrency } from '../hooks/useCurrency'
import { formatCurrency } from '../utils/currencyFormatter'
import { APPROVAL_LEVELS } from '../utils/approvalWorkflow'

function ApprovalSettings() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { getApprovalConfig, updateApprovalConfig } = useExpenseSubmission()
  const { baseCurrency } = useCurrency()

  const [config, setConfig] = useState(null)
  const [hasChanges, setHasChanges] = useState(false)
  const [message, setMessage] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const currentConfig = getApprovalConfig()
    if (currentConfig) {
      setConfig(currentConfig)
    }
  }, [getApprovalConfig])

  // Only allow Admin access
  useEffect(() => {
    if (user && user.role !== 'Admin') {
      navigate('/dashboard')
    }
  }, [user, navigate])

  const handleConfigChange = (field, value) => {
    setConfig(prev => ({ ...prev, [field]: value }))
    setHasChanges(true)
  }

  const handleThresholdChange = (value) => {
    const numValue = value === '' ? null : parseFloat(value)
    setConfig(prev => ({
      ...prev,
      financeApprovalThreshold: numValue,
      approvalLevels: prev.approvalLevels.map(level =>
        level.level === APPROVAL_LEVELS.FINANCE
          ? { ...level, threshold: numValue }
          : level
      )
    }))
    setHasChanges(true)
  }

  const handleAutoApproveChange = (value) => {
    const numValue = value === '' ? null : parseFloat(value)
    setConfig(prev => ({ ...prev, autoApproveBelow: numValue }))
    setHasChanges(true)
  }

  const handleSave = () => {
    setIsSaving(true)
    try {
      // Validate configuration
      if (config.requireFinanceApproval && !config.financeApprovalThreshold) {
        setMessage({
          type: 'error',
          text: 'Please set a finance approval threshold or disable finance approval'
        })
        setIsSaving(false)
        return
      }

      if (config.autoApproveBelow && config.autoApproveBelow < 0) {
        setMessage({
          type: 'error',
          text: 'Auto-approve threshold must be a positive number'
        })
        setIsSaving(false)
        return
      }

      updateApprovalConfig(config)
      setHasChanges(false)
      setMessage({
        type: 'success',
        text: 'Approval settings saved successfully!'
      })
      setTimeout(() => setMessage(null), 3000)
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.message || 'Failed to save settings'
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset to the current saved settings? All unsaved changes will be lost.')) {
      const currentConfig = getApprovalConfig()
      setConfig(currentConfig)
      setHasChanges(false)
      setMessage({
        type: 'info',
        text: 'Settings reset to last saved configuration'
      })
      setTimeout(() => setMessage(null), 3000)
    }
  }

  if (!config) {
    return (
      <div className="approval-settings">
        <div className="loading">Loading settings...</div>
      </div>
    )
  }

  return (
    <div className="approval-settings">
      <div className="page-header">
        <div>
          <h1>Approval Workflow Settings</h1>
          <p className="page-subtitle">
            Configure approval hierarchies and thresholds for expense submissions
          </p>
        </div>
        <button onClick={() => navigate('/dashboard')} className="btn-secondary">
          Back to Dashboard
        </button>
      </div>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="settings-container">
        {/* Manager Approval Settings */}
        <div className="settings-section">
          <div className="section-header">
            <div className="section-icon">👤</div>
            <div>
              <h2>Manager Approval</h2>
              <p className="section-description">
                Configure whether expenses require manager approval
              </p>
            </div>
          </div>

          <div className="setting-item">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={config.requireManagerApproval}
                onChange={(e) => handleConfigChange('requireManagerApproval', e.target.checked)}
              />
              <span className="toggle-switch-slider"></span>
              <div className="toggle-text">
                <strong>Require Manager Approval</strong>
                <p>All expenses must be approved by the submitter's department manager</p>
              </div>
            </label>
          </div>

          {!config.requireManagerApproval && (
            <div className="warning-message">
              <span className="warning-icon">⚠️</span>
              <p>
                <strong>Warning:</strong> Disabling manager approval means expenses will either go
                directly to finance approval (if enabled) or be auto-approved. This is not recommended
                for most organizations.
              </p>
            </div>
          )}
        </div>

        {/* Finance Approval Settings */}
        <div className="settings-section">
          <div className="section-header">
            <div className="section-icon">💰</div>
            <div>
              <h2>Finance Approval</h2>
              <p className="section-description">
                Configure when expenses require finance team approval
              </p>
            </div>
          </div>

          <div className="setting-item">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={config.requireFinanceApproval}
                onChange={(e) => handleConfigChange('requireFinanceApproval', e.target.checked)}
              />
              <span className="toggle-switch-slider"></span>
              <div className="toggle-text">
                <strong>Require Finance Approval</strong>
                <p>Expenses above a certain threshold require finance team approval</p>
              </div>
            </label>
          </div>

          {config.requireFinanceApproval && (
            <div className="setting-item">
              <label htmlFor="financeThreshold" className="setting-label">
                Finance Approval Threshold
              </label>
              <p className="setting-help">
                Expenses at or above this amount require finance approval after manager approval
              </p>
              <div className="input-with-currency">
                <span className="currency-prefix">{baseCurrency}</span>
                <input
                  id="financeThreshold"
                  type="number"
                  min="0"
                  step="100"
                  value={config.financeApprovalThreshold || ''}
                  onChange={(e) => handleThresholdChange(e.target.value)}
                  placeholder="e.g., 1000"
                  className="threshold-input"
                />
              </div>
              {config.financeApprovalThreshold && (
                <p className="threshold-preview">
                  Expenses {formatCurrency(config.financeApprovalThreshold, baseCurrency)} and above
                  will require finance approval
                </p>
              )}
            </div>
          )}
        </div>

        {/* Auto-Approval Settings */}
        <div className="settings-section">
          <div className="section-header">
            <div className="section-icon">⚡</div>
            <div>
              <h2>Auto-Approval</h2>
              <p className="section-description">
                Automatically approve small expenses without manual review
              </p>
            </div>
          </div>

          <div className="setting-item">
            <label htmlFor="autoApprove" className="setting-label">
              Auto-Approve Below (Optional)
            </label>
            <p className="setting-help">
              Expenses below this amount are automatically approved without requiring any manual approval.
              Leave empty to disable auto-approval.
            </p>
            <div className="input-with-currency">
              <span className="currency-prefix">{baseCurrency}</span>
              <input
                id="autoApprove"
                type="number"
                min="0"
                step="10"
                value={config.autoApproveBelow || ''}
                onChange={(e) => handleAutoApproveChange(e.target.value)}
                placeholder="e.g., 50 (or leave empty)"
                className="threshold-input"
              />
            </div>
            {config.autoApproveBelow && (
              <p className="threshold-preview">
                Expenses below {formatCurrency(config.autoApproveBelow, baseCurrency)} will be
                automatically approved
              </p>
            )}
          </div>

          {config.autoApproveBelow && (
            <div className="info-message">
              <span className="info-icon">ℹ️</span>
              <p>
                <strong>Note:</strong> Auto-approved expenses will still be visible in reports and
                can be reviewed by finance and admin users. This setting is useful for small,
                routine expenses like office supplies or minor travel costs.
              </p>
            </div>
          )}
        </div>

        {/* Approval Flow Summary */}
        <div className="settings-section">
          <div className="section-header">
            <div className="section-icon">📊</div>
            <div>
              <h2>Current Approval Flow</h2>
              <p className="section-description">
                Summary of how expenses will be routed based on current settings
              </p>
            </div>
          </div>

          <div className="approval-flow-diagram">
            <div className="flow-step">
              <div className="flow-icon">📝</div>
              <div className="flow-content">
                <strong>Expense Submitted</strong>
                <p>Employee submits an expense</p>
              </div>
            </div>

            <div className="flow-arrow">↓</div>

            {config.autoApproveBelow && (
              <>
                <div className="flow-decision">
                  <div className="decision-icon">❓</div>
                  <div className="decision-content">
                    <strong>Amount Check</strong>
                    <p>Is the expense less than {formatCurrency(config.autoApproveBelow, baseCurrency)}?</p>
                  </div>
                </div>

                <div className="flow-branches">
                  <div className="flow-branch">
                    <div className="branch-label yes">Yes</div>
                    <div className="flow-arrow">↓</div>
                    <div className="flow-step success">
                      <div className="flow-icon">✅</div>
                      <div className="flow-content">
                        <strong>Auto-Approved</strong>
                        <p>No manual approval needed</p>
                      </div>
                    </div>
                  </div>

                  <div className="flow-branch">
                    <div className="branch-label no">No</div>
                    <div className="flow-arrow">↓</div>
                  </div>
                </div>
              </>
            )}

            {config.requireManagerApproval ? (
              <>
                <div className="flow-step">
                  <div className="flow-icon">👤</div>
                  <div className="flow-content">
                    <strong>Manager Approval</strong>
                    <p>Department manager reviews</p>
                  </div>
                </div>
                <div className="flow-arrow">↓</div>
              </>
            ) : (
              <div className="flow-note">
                <span className="note-icon">⚠️</span>
                <p>Manager approval is disabled</p>
              </div>
            )}

            {config.requireFinanceApproval && config.financeApprovalThreshold ? (
              <>
                <div className="flow-decision">
                  <div className="decision-icon">❓</div>
                  <div className="decision-content">
                    <strong>Amount Check</strong>
                    <p>Is the expense ≥ {formatCurrency(config.financeApprovalThreshold, baseCurrency)}?</p>
                  </div>
                </div>

                <div className="flow-branches">
                  <div className="flow-branch">
                    <div className="branch-label yes">Yes</div>
                    <div className="flow-arrow">↓</div>
                    <div className="flow-step">
                      <div className="flow-icon">💰</div>
                      <div className="flow-content">
                        <strong>Finance Approval</strong>
                        <p>Finance team reviews</p>
                      </div>
                    </div>
                    <div className="flow-arrow">↓</div>
                  </div>

                  <div className="flow-branch">
                    <div className="branch-label no">No</div>
                    <div className="flow-arrow">↓</div>
                  </div>
                </div>
              </>
            ) : (
              config.requireFinanceApproval && (
                <div className="flow-note">
                  <span className="note-icon">⚠️</span>
                  <p>Finance approval enabled but no threshold set</p>
                </div>
              )
            )}

            <div className="flow-step success">
              <div className="flow-icon">✅</div>
              <div className="flow-content">
                <strong>Approved</strong>
                <p>Expense is approved for processing</p>
              </div>
            </div>
          </div>
        </div>

        {/* Save/Reset Buttons */}
        <div className="settings-actions">
          <button
            onClick={handleReset}
            className="btn-secondary"
            disabled={!hasChanges || isSaving}
          >
            Reset Changes
          </button>
          <button
            onClick={handleSave}
            className="btn-primary"
            disabled={!hasChanges || isSaving}
          >
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

        {hasChanges && (
          <div className="unsaved-changes-notice">
            <span className="warning-icon">⚠️</span>
            <p>You have unsaved changes. Click "Save Settings" to apply them.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default ApprovalSettings
