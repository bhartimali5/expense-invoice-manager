import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useSegments } from '../hooks/useSegments'
import { useDepartments } from '../hooks/useDepartments'
import { ROLES } from '../utils/constants'
import { SEGMENT_COLORS, SEGMENT_ICONS } from '../utils/segments'

function SegmentManagement() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { getSegmentsWithUsage, createSegment, updateSegment, deleteSegment, toggleSegmentStatus } = useSegments()
  const { departments } = useDepartments()

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingSegment, setEditingSegment] = useState(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all') // all, active, inactive
  const [message, setMessage] = useState(null)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#2196F3',
    icon: '📋',
    departments: [],
    roles: [],
    isActive: true
  })
  const [formErrors, setFormErrors] = useState({})

  const segmentsWithUsage = getSegmentsWithUsage()

  // Filter segments
  const filteredSegments = segmentsWithUsage.filter(segment => {
    const matchesSearch = segment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         segment.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === 'all' ||
                         (filterStatus === 'active' && segment.isActive) ||
                         (filterStatus === 'inactive' && !segment.isActive)
    return matchesSearch && matchesStatus
  })

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      color: '#2196F3',
      icon: '📋',
      departments: [],
      roles: [],
      isActive: true
    })
    setFormErrors({})
    setEditingSegment(null)
    setShowCreateForm(false)
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: null }))
    }
  }

  const handleDepartmentToggle = (deptName) => {
    setFormData(prev => ({
      ...prev,
      departments: prev.departments.includes(deptName)
        ? prev.departments.filter(d => d !== deptName)
        : [...prev.departments, deptName]
    }))
  }

  const handleRoleToggle = (role) => {
    setFormData(prev => ({
      ...prev,
      roles: prev.roles.includes(role)
        ? prev.roles.filter(r => r !== role)
        : [...prev.roles, role]
    }))
  }

  const validateForm = () => {
    const errors = {}

    if (!formData.name || formData.name.trim().length < 2) {
      errors.name = 'Segment name must be at least 2 characters'
    }

    if (!formData.description || formData.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleCreate = () => {
    if (!validateForm()) {
      setMessage({ type: 'error', text: 'Please fix the errors before saving' })
      setTimeout(() => setMessage(null), 3000)
      return
    }

    try {
      createSegment(formData, user)
      setMessage({ type: 'success', text: 'Segment created successfully!' })
      setTimeout(() => setMessage(null), 3000)
      resetForm()
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleEdit = (segment) => {
    setEditingSegment(segment)
    setFormData({
      name: segment.name,
      description: segment.description,
      color: segment.color,
      icon: segment.icon,
      departments: segment.departments || [],
      roles: segment.roles || [],
      isActive: segment.isActive
    })
    setShowCreateForm(true)
  }

  const handleUpdate = () => {
    if (!validateForm()) {
      setMessage({ type: 'error', text: 'Please fix the errors before saving' })
      setTimeout(() => setMessage(null), 3000)
      return
    }

    try {
      updateSegment(editingSegment.id, formData, user)
      setMessage({ type: 'success', text: 'Segment updated successfully!' })
      setTimeout(() => setMessage(null), 3000)
      resetForm()
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleDelete = (segment) => {
    setShowDeleteDialog(segment)
  }

  const confirmDelete = (reassignToId) => {
    try {
      const result = deleteSegment(showDeleteDialog.id, reassignToId)
      setMessage({
        type: 'success',
        text: `Segment deleted. ${result.affectedExpensesCount} expenses reassigned to "${result.reassignedTo}"`
      })
      setTimeout(() => setMessage(null), 3000)
      setShowDeleteDialog(null)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleToggleStatus = (segmentId) => {
    try {
      const newStatus = toggleSegmentStatus(segmentId)
      setMessage({
        type: 'success',
        text: `Segment ${newStatus ? 'activated' : 'deactivated'} successfully`
      })
      setTimeout(() => setMessage(null), 3000)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      setTimeout(() => setMessage(null), 3000)
    }
  }

  return (
    <div className="segment-management">
      <div className="page-header">
        <div>
          <h1>Segment Management</h1>
          <p className="page-subtitle">
            Create and manage cost categories (segments) for expense allocation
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

      {/* Info Card */}
      <div className="info-card">
        <div className="info-icon">ℹ️</div>
        <div className="info-content">
          <strong>About Segments</strong>
          <p>
            Segments (cost categories) help employees allocate expenses to specific areas like Marketing,
            R&D, or Operations. You can restrict segments to specific departments or roles to ensure
            teams only see relevant categories.
          </p>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="segments-actions-bar">
        <div className="search-filter-group">
          <input
            type="text"
            placeholder="Search segments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Segments</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="btn-primary"
        >
          + Create New Segment
        </button>
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <div className="segment-form-modal">
          <div className="modal-backdrop" onClick={resetForm}></div>
          <div className="modal-content">
            <div className="modal-header">
              <h2>{editingSegment ? 'Edit Segment' : 'Create New Segment'}</h2>
              <button onClick={resetForm} className="modal-close">×</button>
            </div>

            <div className="modal-body">
              <div className="form-field">
                <label htmlFor="name">
                  Segment Name <span className="required">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="e.g., Marketing, Research, Operations"
                  className={formErrors.name ? 'error' : ''}
                />
                {formErrors.name && <span className="error-message">{formErrors.name}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="description">
                  Description <span className="required">*</span>
                </label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Explain what expenses belong in this category..."
                  rows="3"
                  className={formErrors.description ? 'error' : ''}
                />
                {formErrors.description && <span className="error-message">{formErrors.description}</span>}
                <span className="char-count">{formData.description.length} characters</span>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="color">Color</label>
                  <div className="color-picker-group">
                    <input
                      id="color"
                      type="color"
                      value={formData.color}
                      onChange={(e) => handleInputChange('color', e.target.value)}
                    />
                    <div className="color-swatches">
                      {SEGMENT_COLORS.slice(0, 8).map(color => (
                        <button
                          key={color}
                          type="button"
                          className={`color-swatch ${formData.color === color ? 'selected' : ''}`}
                          style={{ backgroundColor: color }}
                          onClick={() => handleInputChange('color', color)}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="icon">Icon</label>
                  <div className="icon-picker-group">
                    <span className="icon-preview">{formData.icon}</span>
                    <select
                      id="icon"
                      value={formData.icon}
                      onChange={(e) => handleInputChange('icon', e.target.value)}
                    >
                      {SEGMENT_ICONS.map(icon => (
                        <option key={icon} value={icon}>{icon}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="form-field">
                <label>Department Access</label>
                <p className="field-hint">
                  Leave empty to make this segment available to all departments
                </p>
                <div className="checkbox-group">
                  {departments.map(dept => (
                    <label key={dept.id} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={formData.departments.includes(dept.name)}
                        onChange={() => handleDepartmentToggle(dept.name)}
                      />
                      {dept.name}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <label>Role Access</label>
                <p className="field-hint">
                  Leave empty to make this segment available to all roles
                </p>
                <div className="checkbox-group">
                  {Object.values(ROLES).map(role => (
                    <label key={role} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={formData.roles.includes(role)}
                        onChange={() => handleRoleToggle(role)}
                      />
                      {role}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => handleInputChange('isActive', e.target.checked)}
                  />
                  Active (visible to users)
                </label>
              </div>
            </div>

            <div className="modal-footer">
              <button onClick={resetForm} className="btn-secondary">
                Cancel
              </button>
              <button
                onClick={editingSegment ? handleUpdate : handleCreate}
                className="btn-primary"
              >
                {editingSegment ? 'Update Segment' : 'Create Segment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {showDeleteDialog && (
        <div className="segment-form-modal">
          <div className="modal-backdrop" onClick={() => setShowDeleteDialog(null)}></div>
          <div className="modal-content modal-small">
            <div className="modal-header">
              <h2>Delete Segment</h2>
              <button onClick={() => setShowDeleteDialog(null)} className="modal-close">×</button>
            </div>

            <div className="modal-body">
              <p>
                Are you sure you want to delete the segment <strong>"{showDeleteDialog.name}"</strong>?
              </p>
              {showDeleteDialog.usageCount > 0 && (
                <div className="warning-box">
                  <p>
                    ⚠️ This segment is used in <strong>{showDeleteDialog.usageCount}</strong> expense(s).
                  </p>
                  <p>These expenses will be reassigned to the "Other" category.</p>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button onClick={() => setShowDeleteDialog(null)} className="btn-secondary">
                Cancel
              </button>
              <button
                onClick={() => confirmDelete('other')}
                className="btn-reject"
              >
                Delete Segment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Segments Grid */}
      <div className="segments-grid">
        {filteredSegments.length === 0 ? (
          <div className="empty-state">
            <h3>No segments found</h3>
            <p>
              {searchTerm ? 'Try adjusting your search' : 'Create your first segment to get started'}
            </p>
          </div>
        ) : (
          filteredSegments.map(segment => (
            <div key={segment.id} className={`segment-card ${!segment.isActive ? 'inactive' : ''}`}>
              <div className="segment-card-header">
                <div className="segment-title-group">
                  <span className="segment-icon" style={{ color: segment.color }}>
                    {segment.icon}
                  </span>
                  <div>
                    <h3>{segment.name}</h3>
                    {!segment.isActive && <span className="inactive-badge">Inactive</span>}
                  </div>
                </div>
                <div className="segment-card-actions">
                  <button
                    onClick={() => handleEdit(segment)}
                    className="btn-icon"
                    title="Edit"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleToggleStatus(segment.id)}
                    className="btn-icon"
                    title={segment.isActive ? 'Deactivate' : 'Activate'}
                  >
                    {segment.isActive ? '👁️' : '👁️‍🗨️'}
                  </button>
                  <button
                    onClick={() => handleDelete(segment)}
                    className="btn-icon btn-danger"
                    title="Delete"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              <div className="segment-card-body">
                <p className="segment-description">{segment.description}</p>

                <div className="segment-meta">
                  <div className="meta-item">
                    <span className="meta-label">Usage:</span>
                    <span className="meta-value">{segment.usageCount} expenses</span>
                  </div>

                  {segment.departments.length > 0 && (
                    <div className="meta-item">
                      <span className="meta-label">Departments:</span>
                      <div className="badge-list">
                        {segment.departments.map(dept => (
                          <span key={dept} className="department-badge-small">{dept}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {segment.roles.length > 0 && (
                    <div className="meta-item">
                      <span className="meta-label">Roles:</span>
                      <div className="badge-list">
                        {segment.roles.map(role => (
                          <span key={role} className="role-badge-small">{role}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {segment.departments.length === 0 && segment.roles.length === 0 && (
                    <div className="meta-item">
                      <span className="meta-value">✓ Available to all users</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="segment-card-footer">
                <span className="color-indicator" style={{ backgroundColor: segment.color }}></span>
                <span className="segment-id">ID: {segment.id}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default SegmentManagement
