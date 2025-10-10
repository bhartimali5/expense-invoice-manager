import React, { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useDepartments } from '../hooks/useDepartments'
import { useNavigate } from 'react-router-dom'
import { getRolesList } from '../utils/constants'

function UserManagement() {
  const { user, getAllUsers, updateUserRole } = useAuth()
  const { departments: deptList } = useDepartments()
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [editingUser, setEditingUser] = useState(null)
  const [selectedRole, setSelectedRole] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [message, setMessage] = useState('')

  const roles = getRolesList()
  const departments = deptList.map(d => d.name).sort()

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = () => {
    const allUsers = getAllUsers()
    setUsers(allUsers)
  }

  const handleEditClick = (userToEdit) => {
    setEditingUser(userToEdit)
    setSelectedRole(userToEdit.role)
    setSelectedDepartment(userToEdit.department)
    setMessage('')
  }

  const handleCancelEdit = () => {
    setEditingUser(null)
    setSelectedRole('')
    setSelectedDepartment('')
    setMessage('')
  }

  const handleSaveChanges = () => {
    if (!selectedRole || !selectedDepartment) {
      setMessage('Please select both role and department')
      return
    }

    const result = updateUserRole(editingUser.id, selectedRole, selectedDepartment)

    if (result.success) {
      setMessage('User updated successfully')
      loadUsers()
      setEditingUser(null)
      setSelectedRole('')
      setSelectedDepartment('')

      // Clear success message after 3 seconds
      setTimeout(() => setMessage(''), 3000)
    } else {
      setMessage(result.message)
    }
  }

  return (
    <div className="user-management">
      <div className="page-header">
        <h1>User Management</h1>
        <button onClick={() => navigate('/dashboard')} className="btn-secondary">
          Back to Dashboard
        </button>
      </div>

      {message && (
        <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="users-table-container">
        <table className="users-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Department</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  {editingUser?.id === u.id ? (
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="role-select"
                    >
                      {roles.map(role => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  ) : (
                    <span className={`role-badge role-${u.role?.toLowerCase()}`}>{u.role}</span>
                  )}
                </td>
                <td>
                  {editingUser?.id === u.id ? (
                    <select
                      value={selectedDepartment}
                      onChange={(e) => setSelectedDepartment(e.target.value)}
                      className="department-select"
                    >
                      {departments.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  ) : (
                    <span className="department-badge">{u.department}</span>
                  )}
                </td>
                <td>
                  {editingUser?.id === u.id ? (
                    <div className="action-buttons">
                      <button onClick={handleSaveChanges} className="btn-save">Save</button>
                      <button onClick={handleCancelEdit} className="btn-cancel">Cancel</button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleEditClick(u)}
                      className="btn-edit"
                      disabled={u.id === user?.id && u.role === 'Admin'}
                    >
                      Edit
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {users.length === 0 && (
          <p className="no-users">No users found</p>
        )}
      </div>
    </div>
  )
}

export default UserManagement
