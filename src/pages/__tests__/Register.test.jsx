import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '../../context/AuthContext'
import Register from '../Register'

const mockNavigate = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

const renderRegister = () => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <Register />
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('Register Page', () => {
  beforeEach(() => {
    localStorage.clear()
    mockNavigate.mockClear()
  })

  it('should render registration form', () => {
    renderRegister()

    expect(screen.getByRole('heading', { name: /register/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /register/i })).toBeInTheDocument()
  })

  it('should have a link to login page', () => {
    renderRegister()

    const loginLink = screen.getByRole('link', { name: /login here/i })
    expect(loginLink).toBeInTheDocument()
    expect(loginLink).toHaveAttribute('href', '/login')
  })

  it('should allow user to type in all fields', async () => {
    const user = userEvent.setup()
    renderRegister()

    const nameInput = screen.getByLabelText(/name/i)
    const emailInput = screen.getByLabelText(/email/i)
    const passwordInput = screen.getByLabelText(/password/i)

    await user.type(nameInput, 'John Doe')
    await user.type(emailInput, 'john@example.com')
    await user.type(passwordInput, 'password123')

    expect(nameInput).toHaveValue('John Doe')
    expect(emailInput).toHaveValue('john@example.com')
    expect(passwordInput).toHaveValue('password123')
  })

  it('should successfully register a new user', async () => {
    const user = userEvent.setup()
    renderRegister()

    const nameInput = screen.getByLabelText(/name/i)
    const emailInput = screen.getByLabelText(/email/i)
    const passwordInput = screen.getByLabelText(/password/i)
    const registerButton = screen.getByRole('button', { name: /register/i })

    await user.type(nameInput, 'John Doe')
    await user.type(emailInput, 'john@example.com')
    await user.type(passwordInput, 'password123')
    await user.click(registerButton)

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })

    // Verify user was saved to localStorage
    const users = JSON.parse(localStorage.getItem('users'))
    expect(users).toHaveLength(1)
    expect(users[0].name).toBe('John Doe')
    expect(users[0].email).toBe('john@example.com')

    // Verify user was auto-logged in
    const currentUser = JSON.parse(localStorage.getItem('currentUser'))
    expect(currentUser.name).toBe('John Doe')
    expect(currentUser.email).toBe('john@example.com')
    expect(currentUser.password).toBeUndefined()
  })

  it('should show error when email already exists', async () => {
    // Pre-populate with existing user
    const existingUser = {
      id: '1',
      name: 'Existing User',
      email: 'john@example.com',
      password: 'oldpassword'
    }
    localStorage.setItem('users', JSON.stringify([existingUser]))

    const user = userEvent.setup()
    renderRegister()

    const nameInput = screen.getByLabelText(/name/i)
    const emailInput = screen.getByLabelText(/email/i)
    const passwordInput = screen.getByLabelText(/password/i)
    const registerButton = screen.getByRole('button', { name: /register/i })

    await user.type(nameInput, 'John Doe')
    await user.type(emailInput, 'john@example.com')
    await user.type(passwordInput, 'password123')
    await user.click(registerButton)

    await waitFor(() => {
      expect(screen.getByText(/user with this email already exists/i)).toBeInTheDocument()
    })

    // Should not navigate
    expect(mockNavigate).not.toHaveBeenCalled()
  })

  it('should require all fields', () => {
    renderRegister()

    const nameInput = screen.getByLabelText(/name/i)
    const emailInput = screen.getByLabelText(/email/i)
    const passwordInput = screen.getByLabelText(/password/i)

    expect(nameInput).toBeRequired()
    expect(emailInput).toBeRequired()
    expect(passwordInput).toBeRequired()
  })

  it('should have email input of type email', () => {
    renderRegister()

    const emailInput = screen.getByLabelText(/email/i)
    expect(emailInput).toHaveAttribute('type', 'email')
  })

  it('should have password input of type password', () => {
    renderRegister()

    const passwordInput = screen.getByLabelText(/password/i)
    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('should register multiple users successfully', async () => {
    const user1 = userEvent.setup()

    // Register first user
    const { unmount } = renderRegister()

    await user1.type(screen.getByLabelText(/name/i), 'User One')
    await user1.type(screen.getByLabelText(/email/i), 'user1@example.com')
    await user1.type(screen.getByLabelText(/password/i), 'password1')
    await user1.click(screen.getByRole('button', { name: /register/i }))

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })

    unmount()
    mockNavigate.mockClear()
    localStorage.removeItem('currentUser') // Logout first user

    // Register second user
    const user2 = userEvent.setup()
    renderRegister()

    await user2.type(screen.getByLabelText(/name/i), 'User Two')
    await user2.type(screen.getByLabelText(/email/i), 'user2@example.com')
    await user2.type(screen.getByLabelText(/password/i), 'password2')
    await user2.click(screen.getByRole('button', { name: /register/i }))

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })

    // Verify both users are in localStorage
    const users = JSON.parse(localStorage.getItem('users'))
    expect(users).toHaveLength(2)
    expect(users[0].email).toBe('user1@example.com')
    expect(users[1].email).toBe('user2@example.com')
  })

  it('should auto-login user after successful registration', async () => {
    const user = userEvent.setup()
    renderRegister()

    await user.type(screen.getByLabelText(/name/i), 'John Doe')
    await user.type(screen.getByLabelText(/email/i), 'john@example.com')
    await user.type(screen.getByLabelText(/password/i), 'password123')
    await user.click(screen.getByRole('button', { name: /register/i }))

    await waitFor(() => {
      const currentUser = JSON.parse(localStorage.getItem('currentUser'))
      expect(currentUser).not.toBeNull()
      expect(currentUser.email).toBe('john@example.com')
    })
  })
})
