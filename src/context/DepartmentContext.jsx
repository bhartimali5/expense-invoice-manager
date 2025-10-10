import React, { createContext, useState, useEffect } from 'react'
import { DEFAULT_DEPARTMENTS, initializeDepartments } from '../utils/constants'

export const DepartmentContext = createContext()

export const DepartmentProvider = ({ children }) => {
  const [departments, setDepartments] = useState([])

  // Load departments from localStorage on mount
  useEffect(() => {
    initializeDepartments()
    loadDepartments()
  }, [])

  const loadDepartments = () => {
    const stored = JSON.parse(localStorage.getItem('departments') || '[]')
    setDepartments(stored)
  }

  // Get all departments
  const getAllDepartments = () => {
    return departments
  }

  // Get department by ID
  const getDepartmentById = (id) => {
    return departments.find(dept => dept.id === id)
  }

  // Get users in a specific department
  const getUsersByDepartment = (departmentName) => {
    const users = JSON.parse(localStorage.getItem('users') || '[]')
    return users.filter(user => user.department === departmentName)
  }

  // Create new department
  const createDepartment = (name) => {
    // Check if department already exists
    const exists = departments.find(
      dept => dept.name.toLowerCase() === name.toLowerCase()
    )

    if (exists) {
      return {
        success: false,
        message: 'Department already exists'
      }
    }

    const newDepartment = {
      id: `dept-${Date.now()}`,
      name: name.trim(),
      isDefault: false,
      createdAt: new Date().toISOString()
    }

    const updated = [...departments, newDepartment]
    localStorage.setItem('departments', JSON.stringify(updated))
    setDepartments(updated)

    return {
      success: true,
      message: 'Department created successfully',
      department: newDepartment
    }
  }

  // Update department name
  const updateDepartment = (id, newName) => {
    const dept = departments.find(d => d.id === id)

    if (!dept) {
      return {
        success: false,
        message: 'Department not found'
      }
    }

    // Can't rename default departments
    if (dept.isDefault) {
      return {
        success: false,
        message: 'Cannot rename default departments'
      }
    }

    // Check if new name already exists
    const exists = departments.find(
      d => d.id !== id && d.name.toLowerCase() === newName.toLowerCase()
    )

    if (exists) {
      return {
        success: false,
        message: 'Department name already exists'
      }
    }

    const oldName = dept.name

    // Update department
    const updatedDepts = departments.map(d =>
      d.id === id ? { ...d, name: newName.trim() } : d
    )
    localStorage.setItem('departments', JSON.stringify(updatedDepts))
    setDepartments(updatedDepts)

    // Update all users with this department
    const users = JSON.parse(localStorage.getItem('users') || '[]')
    const updatedUsers = users.map(user =>
      user.department === oldName ? { ...user, department: newName.trim() } : user
    )
    localStorage.setItem('users', JSON.stringify(updatedUsers))

    // Update current user if they're in this department
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null')
    if (currentUser && currentUser.department === oldName) {
      currentUser.department = newName.trim()
      localStorage.setItem('currentUser', JSON.stringify(currentUser))
    }

    return {
      success: true,
      message: 'Department updated successfully'
    }
  }

  // Delete department
  const deleteDepartment = (id) => {
    const dept = departments.find(d => d.id === id)

    if (!dept) {
      return {
        success: false,
        message: 'Department not found'
      }
    }

    // Can't delete default departments
    if (dept.isDefault) {
      return {
        success: false,
        message: 'Cannot delete default departments'
      }
    }

    // Check if department has users
    const users = getUsersByDepartment(dept.name)
    if (users.length > 0) {
      return {
        success: false,
        message: `Cannot delete department with ${users.length} assigned user(s). Please reassign them first.`
      }
    }

    // Delete department
    const updatedDepts = departments.filter(d => d.id !== id)
    localStorage.setItem('departments', JSON.stringify(updatedDepts))
    setDepartments(updatedDepts)

    return {
      success: true,
      message: 'Department deleted successfully'
    }
  }

  // Get department statistics
  const getDepartmentStats = () => {
    const users = JSON.parse(localStorage.getItem('users') || '[]')

    return departments.map(dept => ({
      ...dept,
      userCount: users.filter(u => u.department === dept.name).length,
      users: users.filter(u => u.department === dept.name).map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role
      }))
    }))
  }

  const value = {
    departments,
    getAllDepartments,
    getDepartmentById,
    getUsersByDepartment,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    getDepartmentStats,
    loadDepartments
  }

  return (
    <DepartmentContext.Provider value={value}>
      {children}
    </DepartmentContext.Provider>
  )
}
