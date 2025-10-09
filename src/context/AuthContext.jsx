import React, { createContext, useState, useEffect } from 'react'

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

      // Create new user
      const newUser = {
        id: Date.now().toString(),
        name: userData.name,
        email: userData.email,
        password: userData.password, // Note: In production, this should be hashed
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

  const value = {
    user,
    login,
    logout,
    register,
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
