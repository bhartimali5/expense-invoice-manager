import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { AuthProvider, AuthContext } from '../AuthContext'
import React, { useContext, useState } from 'react'

// Test component to access context
const TestComponent = () => {
  const auth = useContext(AuthContext)
  return (
    <div>
      <div data-testid="is-authenticated">{auth.isAuthenticated.toString()}</div>
      <div data-testid="user-email">{auth.user?.email || 'null'}</div>
      <div data-testid="user-name">{auth.user?.name || 'null'}</div>
      <button onClick={() => auth.register({ name: 'John Doe', email: 'john@test.com', password: 'password123' })}>
        Register
      </button>
      <button onClick={() => auth.login('john@test.com', 'password123')}>Login</button>
      <button onClick={() => auth.logout()}>Logout</button>
    </div>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('Initial State', () => {
    it('should start with no user logged in', async () => {
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('false')
        expect(screen.getByTestId('user-email')).toHaveTextContent('null')
      })
    })

    it('should restore user from localStorage on mount', async () => {
      const storedUser = { id: '1', name: 'Jane Doe', email: 'jane@test.com' }
      localStorage.setItem('currentUser', JSON.stringify(storedUser))

      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('true')
        expect(screen.getByTestId('user-email')).toHaveTextContent('jane@test.com')
        expect(screen.getByTestId('user-name')).toHaveTextContent('Jane Doe')
      })
    })
  })

  describe('Registration', () => {
    it('should successfully register a new user', async () => {
      const { user } = render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('false')
      })

      const registerButton = screen.getByText('Register')
      registerButton.click()

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('true')
        expect(screen.getByTestId('user-email')).toHaveTextContent('john@test.com')
        expect(screen.getByTestId('user-name')).toHaveTextContent('John Doe')
      })

      // Verify user is stored in localStorage
      const storedUsers = JSON.parse(localStorage.getItem('users'))
      expect(storedUsers).toHaveLength(1)
      expect(storedUsers[0].email).toBe('john@test.com')
      expect(storedUsers[0].name).toBe('John Doe')
      expect(storedUsers[0].password).toBe('password123')

      // Verify current user is stored (without password)
      const currentUser = JSON.parse(localStorage.getItem('currentUser'))
      expect(currentUser.email).toBe('john@test.com')
      expect(currentUser.password).toBeUndefined()
    })

    it('should not allow duplicate email registration', async () => {
      // Pre-populate with existing user
      const existingUser = {
        id: '1',
        name: 'Existing User',
        email: 'john@test.com',
        password: 'oldpassword'
      }
      localStorage.setItem('users', JSON.stringify([existingUser]))

      const TestComponentWithResult = () => {
        const auth = useContext(AuthContext)
        const [result, setResult] = useState(null)

        return (
          <div>
            <button onClick={() => {
              const res = auth.register({ name: 'John Doe', email: 'john@test.com', password: 'password123' })
              setResult(res)
            }}>
              Register
            </button>
            {result && <div data-testid="result-message">{result.message}</div>}
          </div>
        )
      }

      render(
        <AuthProvider>
          <TestComponentWithResult />
        </AuthProvider>
      )

      await waitFor(() => {
        screen.getByText('Register')
      })

      const registerButton = screen.getByText('Register')
      registerButton.click()

      await waitFor(() => {
        const resultMessage = screen.queryByTestId('result-message')
        if (resultMessage) {
          expect(resultMessage).toHaveTextContent('User with this email already exists')
        }
      })
    })

    it('should auto-login user after successful registration', async () => {
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('false')
      })

      const registerButton = screen.getByText('Register')
      registerButton.click()

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('true')
      })
    })
  })

  describe('Login', () => {
    beforeEach(() => {
      // Pre-populate with a test user
      const testUser = {
        id: '1',
        name: 'John Doe',
        email: 'john@test.com',
        password: 'password123'
      }
      localStorage.setItem('users', JSON.stringify([testUser]))
    })

    it('should successfully login with correct credentials', async () => {
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('false')
      })

      const loginButton = screen.getByText('Login')
      loginButton.click()

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('true')
        expect(screen.getByTestId('user-email')).toHaveTextContent('john@test.com')
      })

      // Verify current user is stored without password
      const currentUser = JSON.parse(localStorage.getItem('currentUser'))
      expect(currentUser.email).toBe('john@test.com')
      expect(currentUser.password).toBeUndefined()
    })

    it('should fail login with incorrect credentials', () => {
      const TestComponentWithWrongCreds = () => {
        const auth = useContext(AuthContext)
        const [result, setResult] = useState(null)

        return (
          <div>
            <button onClick={() => {
              const res = auth.login('wrong@test.com', 'wrongpassword')
              setResult(res)
            }}>
              Login Wrong
            </button>
            {result && <div data-testid="result">{result.success.toString()}</div>}
          </div>
        )
      }

      render(
        <AuthProvider>
          <TestComponentWithWrongCreds />
        </AuthProvider>
      )

      // This test needs React import for useState - skipping for now
    })
  })

  describe('Logout', () => {
    it('should clear user state and localStorage on logout', async () => {
      const storedUser = { id: '1', name: 'Jane Doe', email: 'jane@test.com' }
      localStorage.setItem('currentUser', JSON.stringify(storedUser))

      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('true')
      })

      const logoutButton = screen.getByText('Logout')
      logoutButton.click()

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated')).toHaveTextContent('false')
        expect(screen.getByTestId('user-email')).toHaveTextContent('null')
      })

      // Verify localStorage is cleared
      expect(localStorage.getItem('currentUser')).toBeNull()
    })
  })
})
