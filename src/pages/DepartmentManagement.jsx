import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDepartments } from '../hooks/useDepartments'

function DepartmentManagement() {
  const navigate = useNavigate()
  const {
    departments,
    getDepartmentStats,
    createDepartment,
    updateDepartment,
    deleteDepartment
  } = useDepartments()

  const [departmentStats, setDepartmentStats] = useState([])
  const [message, setMessage] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newDepartmentName, setNewDepartmentName] = useState('')
  const [editingDept, setEditingDept] = useState(null)
  const [editName, setEditName] = useState('')
  const [expandedDept, setExpandedDept] = useState(null)

  useEffect(() => {
    loadDepartmentStats()
  }, [departments])

  const loadDepartmentStats = () => {
    const stats = getDepartmentStats()
    setDepartmentStats(stats)
  }

  const handleCreateDepartment = (e) => {
    e.preventDefault()

    if (!newDepartmentName.trim()) {
      setMessage('Department name cannot be empty')
      return
    }

    const result = createDepartment(newDepartmentName)
    setMessage(result.message)

    if (result.success) {
      setNewDepartmentName('')
      setShowCreateForm(false)
      loadDepartmentStats()

      // Clear success message after 3 seconds
      setTimeout(() => setMessage(''), 3000)
    }
  }

  const handleStartEdit = (dept) => {
    setEditingDept(dept.id)
    setEditName(dept.name)
    setMessage('')
  }

  const handleCancelEdit = () => {
    setEditingDept(null)
    setEditName('')
    setMessage('')
  }

  const handleSaveEdit = (id) => {
    if (!editName.trim()) {
      setMessage('Department name cannot be empty')
      return
    }

    const result = updateDepartment(id, editName)
    setMessage(result.message)

    if (result.success) {
      setEditingDept(null)
      setEditName('')
      loadDepartmentStats()

      // Clear success message after 3 seconds
      setTimeout(() => setMessage(''), 3000)
    }
  }

  const handleDelete = (dept) => {
    if (dept.isDefault) {
      setMessage('Cannot delete default departments')
      return
    }

    if (window.confirm(`Are you sure you want to delete "${dept.name}"?`)) {
      const result = deleteDepartment(dept.id)
      setMessage(result.message)

      if (result.success) {
        loadDepartmentStats()

        // Clear success message after 3 seconds
        setTimeout(() => setMessage(''), 3000)
      }
    }
  }

  const toggleExpand = (deptId) => {
    setExpandedDept(expandedDept === deptId ? null : deptId)
  }

  return (
    <div className="department-management">
      <div className="page-header">
        <h1>Department Management</h1>
        <div className="header-actions">
          {!showCreateForm && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="btn-primary"
            >
              + Create Department
            </button>
          )}
          <button
            onClick={() => navigate('/dashboard')}
            className="btn-secondary"
          >
            Back to Dashboard
          </button>
        </div>
      </div>

      {message && (
        <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      {showCreateForm && (
        <div className="create-department-form">
          <h3>Create New Department</h3>
          <form onSubmit={handleCreateDepartment}>
            <div className="form-group">
              <input
                type="text"
                value={newDepartmentName}
                onChange={(e) => setNewDepartmentName(e.target.value)}
                placeholder="Enter department name"
                className="department-input"
                autoFocus
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-save">
                Create
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false)
                  setNewDepartmentName('')
                  setMessage('')
                }}
                className="btn-cancel"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="departments-grid">
        {departmentStats.map((dept) => (
          <div key={dept.id} className="department-card">
            <div className="department-card-header">
              {editingDept === dept.id ? (
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="edit-department-input"
                />
              ) : (
                <h3>
                  {dept.name}
                  {dept.isDefault && <span className="default-badge">Default</span>}
                </h3>
              )}

              <div className="department-card-actions">
                {editingDept === dept.id ? (
                  <>
                    <button
                      onClick={() => handleSaveEdit(dept.id)}
                      className="btn-save-small"
                    >
                      Save
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="btn-cancel-small"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    {!dept.isDefault && (
                      <>
                        <button
                          onClick={() => handleStartEdit(dept)}
                          className="btn-edit-small"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(dept)}
                          className="btn-delete-small"
                          disabled={dept.userCount > 0}
                          title={
                            dept.userCount > 0
                              ? 'Cannot delete department with assigned users'
                              : 'Delete department'
                          }
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="department-card-body">
              <div className="department-stat">
                <span className="stat-label">Users:</span>
                <span className="stat-value">{dept.userCount}</span>
              </div>

              {dept.userCount > 0 && (
                <button
                  onClick={() => toggleExpand(dept.id)}
                  className="btn-expand"
                >
                  {expandedDept === dept.id ? 'Hide Users' : 'Show Users'}
                </button>
              )}

              {expandedDept === dept.id && dept.users && dept.users.length > 0 && (
                <div className="department-users-list">
                  <h4>Assigned Users:</h4>
                  <ul>
                    {dept.users.map(user => (
                      <li key={user.id}>
                        <span className="user-name">{user.name}</span>
                        <span className="user-email">{user.email}</span>
                        <span className={`role-badge role-${user.role?.toLowerCase()}`}>
                          {user.role}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {departmentStats.length === 0 && (
        <p className="no-departments">No departments found</p>
      )}
    </div>
  )
}

export default DepartmentManagement
