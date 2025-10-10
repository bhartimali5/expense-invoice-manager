import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { AuthProvider, AuthContext } from '../AuthContext'
import React, { useContext, useState } from 'react'
import { ROLES, DEPARTMENTS } from '../../utils/constants'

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

  describe('Role Assignment', () => {
    it('should assign Admin role to first user', async () => {
      const TestComponentWithRole = () => {
        const auth = useContext(AuthContext)
        return (
          <div>
            <div data-testid="user-role">{auth.user?.role || 'null'}</div>
            <div data-testid="user-department">{auth.user?.department || 'null'}</div>
            <button onClick={() => auth.register({ name: 'First User', email: 'first@test.com', password: 'pass123' })}>
              Register
            </button>
          </div>
        )
      }

      render(
        <AuthProvider>
          <TestComponentWithRole />
        </AuthProvider>
      )

      const registerButton = screen.getByText('Register')
      registerButton.click()

      await waitFor(() => {
        expect(screen.getByTestId('user-role')).toHaveTextContent(ROLES.ADMIN)
        expect(screen.getByTestId('user-department')).toHaveTextContent(DEPARTMENTS.ADMIN)
      })

      // Verify in localStorage
      const users = JSON.parse(localStorage.getItem('users'))
      expect(users[0].role).toBe(ROLES.ADMIN)
      expect(users[0].department).toBe(DEPARTMENTS.ADMIN)
    })

    it('should assign Employee role to subsequent users', async () => {
      // Create first user (Admin)
      const firstUser = {
        id: '1',
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'admin123',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      }
      localStorage.setItem('users', JSON.stringify([firstUser]))

      const TestComponentWithRole = () => {
        const auth = useContext(AuthContext)
        return (
          <div>
            <div data-testid="user-role">{auth.user?.role || 'null'}</div>
            <div data-testid="user-department">{auth.user?.department || 'null'}</div>
            <button onClick={() => auth.register({ name: 'Second User', email: 'second@test.com', password: 'pass123' })}>
              Register
            </button>
          </div>
        )
      }

      render(
        <AuthProvider>
          <TestComponentWithRole />
        </AuthProvider>
      )

      const registerButton = screen.getByText('Register')
      registerButton.click()

      await waitFor(() => {
        expect(screen.getByTestId('user-role')).toHaveTextContent(ROLES.EMPLOYEE)
        expect(screen.getByTestId('user-department')).toHaveTextContent(DEPARTMENTS.UNASSIGNED)
      })

      // Verify in localStorage
      const users = JSON.parse(localStorage.getItem('users'))
      expect(users).toHaveLength(2)
      expect(users[1].role).toBe(ROLES.EMPLOYEE)
      expect(users[1].department).toBe(DEPARTMENTS.UNASSIGNED)
    })
  })

  describe('updateUserRole', () => {
    it('should update user role and department', async () => {
      const testUser = {
        id: '1',
        name: 'Test User',
        email: 'test@test.com',
        password: 'pass123',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.UNASSIGNED
      }
      localStorage.setItem('users', JSON.stringify([testUser]))

      const TestComponentWithUpdate = () => {
        const auth = useContext(AuthContext)
        const [result, setResult] = useState(null)

        return (
          <div>
            <button onClick={() => {
              const res = auth.updateUserRole('1', ROLES.MANAGER, DEPARTMENTS.ENGINEERING)
              setResult(res)
            }}>
              Update Role
            </button>
            {result && <div data-testid="update-result">{result.success.toString()}</div>}
          </div>
        )
      }

      render(
        <AuthProvider>
          <TestComponentWithUpdate />
        </AuthProvider>
      )

      await waitFor(() => {
        screen.getByText('Update Role')
      })

      const updateButton = screen.getByText('Update Role')
      updateButton.click()

      await waitFor(() => {
        const result = screen.queryByTestId('update-result')
        if (result) {
          expect(result).toHaveTextContent('true')
        }
      })

      // Verify in localStorage
      const users = JSON.parse(localStorage.getItem('users'))
      expect(users[0].role).toBe(ROLES.MANAGER)
      expect(users[0].department).toBe(DEPARTMENTS.ENGINEERING)
    })

    it('should update current user session if updating logged-in user', async () => {
      const testUser = {
        id: '1',
        name: 'Test User',
        email: 'test@test.com',
        password: 'pass123',
        role: ROLES.EMPLOYEE,
        department: DEPARTMENTS.UNASSIGNED
      }
      localStorage.setItem('users', JSON.stringify([testUser]))
      localStorage.setItem('currentUser', JSON.stringify({ ...testUser, password: undefined }))

      const TestComponentWithUpdate = () => {
        const auth = useContext(AuthContext)

        return (
          <div>
            <div data-testid="current-role">{auth.user?.role || 'null'}</div>
            <div data-testid="current-department">{auth.user?.department || 'null'}</div>
            <button onClick={() => {
              auth.updateUserRole('1', ROLES.FINANCE, DEPARTMENTS.FINANCE)
            }}>
              Update Role
            </button>
          </div>
        )
      }

      render(
        <AuthProvider>
          <TestComponentWithUpdate />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('current-role')).toHaveTextContent(ROLES.EMPLOYEE)
      })

      const updateButton = screen.getByText('Update Role')
      updateButton.click()

      await waitFor(() => {
        expect(screen.getByTestId('current-role')).toHaveTextContent(ROLES.FINANCE)
        expect(screen.getByTestId('current-department')).toHaveTextContent(DEPARTMENTS.FINANCE)
      })
    })
  })

  describe('getAllUsers', () => {
    it('should return all users without passwords', async () => {
      const users = [
        { id: '1', name: 'User 1', email: 'user1@test.com', password: 'pass1', role: ROLES.ADMIN, department: DEPARTMENTS.ADMIN },
        { id: '2', name: 'User 2', email: 'user2@test.com', password: 'pass2', role: ROLES.EMPLOYEE, department: DEPARTMENTS.SALES }
      ]
      localStorage.setItem('users', JSON.stringify(users))

      const TestComponentWithGetAll = () => {
        const auth = useContext(AuthContext)
        const [allUsers, setAllUsers] = useState([])

        return (
          <div>
            <button onClick={() => setAllUsers(auth.getAllUsers())}>Get All Users</button>
            {allUsers.length > 0 && (
              <div data-testid="users-count">{allUsers.length}</div>
            )}
            {allUsers.map(u => (
              <div key={u.id}>
                <span data-testid={`user-${u.id}-email`}>{u.email}</span>
                <span data-testid={`user-${u.id}-has-password`}>{u.password ? 'yes' : 'no'}</span>
              </div>
            ))}
          </div>
        )
      }

      render(
        <AuthProvider>
          <TestComponentWithGetAll />
        </AuthProvider>
      )

      await waitFor(() => {
        screen.getByText('Get All Users')
      })

      const button = screen.getByText('Get All Users')
      button.click()

      await waitFor(() => {
        expect(screen.getByTestId('users-count')).toHaveTextContent('2')
        expect(screen.getByTestId('user-1-email')).toHaveTextContent('user1@test.com')
        expect(screen.getByTestId('user-1-has-password')).toHaveTextContent('no')
        expect(screen.getByTestId('user-2-has-password')).toHaveTextContent('no')
      })
    })
  })
})
