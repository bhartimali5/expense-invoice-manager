import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function MyTeam() {
  const navigate = useNavigate()
  const { user, getAllUsers } = useAuth()
  const [teamMembers, setTeamMembers] = useState([])

  useEffect(() => {
    loadTeamMembers()
  }, [user])

  const loadTeamMembers = () => {
    if (!user || !user.department) {
      setTeamMembers([])
      return
    }

    const allUsers = getAllUsers()

    // Filter users in the same department
    const departmentMembers = allUsers.filter(
      u => u.department === user.department && u.id !== user.id
    )

    setTeamMembers(departmentMembers)
  }

  const getRoleBadgeClass = (role) => {
    return `role-badge role-${role?.toLowerCase() || 'employee'}`
  }

  return (
    <div className="my-team">
      <div className="page-header">
        <div>
          <h1>My Team</h1>
          <p className="page-subtitle">
            Employees in <span className="department-highlight">{user?.department}</span> department
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="btn-secondary"
        >
          Back to Dashboard
        </button>
      </div>

      {teamMembers.length === 0 ? (
        <div className="no-team-members">
          <div className="empty-state">
            <h3>No Team Members</h3>
            <p>There are no other employees in your department yet.</p>
          </div>
        </div>
      ) : (
        <>
          <div className="team-stats">
            <div className="stat-card">
              <span className="stat-value">{teamMembers.length}</span>
              <span className="stat-label">
                {teamMembers.length === 1 ? 'Team Member' : 'Team Members'}
              </span>
            </div>
            <div className="stat-card">
              <span className="stat-value">
                {teamMembers.filter(m => m.role === 'Employee').length}
              </span>
              <span className="stat-label">Employees</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">
                {teamMembers.filter(m => m.role === 'Manager').length}
              </span>
              <span className="stat-label">Managers</span>
            </div>
          </div>

          <div className="team-members-container">
            <h3>Team Members</h3>
            <div className="team-members-grid">
              {teamMembers.map((member) => (
                <div key={member.id} className="team-member-card">
                  <div className="member-avatar">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="member-info">
                    <h4 className="member-name">{member.name}</h4>
                    <p className="member-email">{member.email}</p>
                    <div className="member-meta">
                      <span className={getRoleBadgeClass(member.role)}>
                        {member.role}
                      </span>
                      <span className="department-badge">{member.department}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="team-table-container">
            <h3>Team Directory</h3>
            <table className="team-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                </tr>
              </thead>
              <tbody>
                {teamMembers.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <div className="table-member-name">
                        <span className="table-avatar">
                          {member.name.charAt(0).toUpperCase()}
                        </span>
                        {member.name}
                      </div>
                    </td>
                    <td>{member.email}</td>
                    <td>
                      <span className={getRoleBadgeClass(member.role)}>
                        {member.role}
                      </span>
                    </td>
                    <td>
                      <span className="department-badge">{member.department}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

export default MyTeam
