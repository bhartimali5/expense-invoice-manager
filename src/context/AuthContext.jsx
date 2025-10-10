import React, { createContext, useState, useEffect } from 'react'
import { ROLES, DEPARTMENTS } from '../utils/constants'

export const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Check if user is logged in on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('currentUser')
    if (storedUser) {
      setUser(JSON.parse(storedUser))
    }
    setLoading(false)
  }, [])

  const register = (userData) => {
    try {
      // Get existing users from localStorage
      const users = JSON.parse(localStorage.getItem('users') || '[]')

      // Check if user already exists
      const existingUser = users.find(u => u.email === userData.email)
      if (existingUser) {
        return { success: false, message: 'User with this email already exists' }
      }

      // Determine if this is the first user (will become Admin)
      const isFirstUser = users.length === 0

      // Create new user with auto-assigned role and department
      const newUser = {
        id: Date.now().toString(),
        name: userData.name,
        email: userData.email,
        password: userData.password, // Note: In production, this should be hashed
        role: isFirstUser ? ROLES.ADMIN : ROLES.EMPLOYEE,
        department: isFirstUser ? DEPARTMENTS.ADMIN : DEPARTMENTS.UNASSIGNED,
        createdAt: new Date().toISOString()
      }

      // Save to users array
      users.push(newUser)
      localStorage.setItem('users', JSON.stringify(users))

      // Auto-login after registration
      const userWithoutPassword = { ...newUser }
      delete userWithoutPassword.password
      setUser(userWithoutPassword)
      localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword))

      return { success: true, message: 'Registration successful' }
    } catch (error) {
      return { success: false, message: 'Registration failed. Please try again.' }
    }
  }

  const login = (email, password) => {
    try {
      // Get users from localStorage
      const users = JSON.parse(localStorage.getItem('users') || '[]')

      // Find user with matching credentials
      const foundUser = users.find(u => u.email === email && u.password === password)

      if (!foundUser) {
        return { success: false, message: 'Invalid email or password' }
      }

      // Store user without password
      const userWithoutPassword = { ...foundUser }
      delete userWithoutPassword.password
      setUser(userWithoutPassword)
      localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword))

      return { success: true, message: 'Login successful' }
    } catch (error) {
      return { success: false, message: 'Login failed. Please try again.' }
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('currentUser')
  }

  const updateUserRole = (userId, newRole, newDepartment) => {
    try {
      // Get all users
      const users = JSON.parse(localStorage.getItem('users') || '[]')

      // Find and update the user
      const userIndex = users.findIndex(u => u.id === userId)
      if (userIndex === -1) {
        return { success: false, message: 'User not found' }
      }

      users[userIndex] = {
        ...users[userIndex],
        role: newRole,
        department: newDepartment
      }

      // Save updated users
      localStorage.setItem('users', JSON.stringify(users))

      // If updating current user, update their session
      if (user && user.id === userId) {
        const updatedUser = { ...users[userIndex] }
        delete updatedUser.password
        setUser(updatedUser)
        localStorage.setItem('currentUser', JSON.stringify(updatedUser))
      }

      return { success: true, message: 'User role updated successfully' }
    } catch (error) {
      return { success: false, message: 'Failed to update user role' }
    }
  }

  const getAllUsers = () => {
    try {
      const users = JSON.parse(localStorage.getItem('users') || '[]')
      // Return users without passwords
      return users.map(u => {
        const { password, ...userWithoutPassword } = u
        return userWithoutPassword
      })
    } catch (error) {
      return []
    }
  }

  const value = {
    user,
    login,
    logout,
    register,
    updateUserRole,
    getAllUsers,
    isAuthenticated: !!user
  }

  if (loading) {
    return <div>Loading...</div>
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
