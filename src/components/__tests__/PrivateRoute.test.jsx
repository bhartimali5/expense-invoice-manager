import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '../../context/AuthContext'
import PrivateRoute from '../PrivateRoute'

const ProtectedComponent = () => <div>Protected Content</div>
const LoginComponent = () => <div>Login Page</div>

const renderPrivateRoute = () => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginComponent />} />
          <Route
            path="/protected"
            element={
              <PrivateRoute>
                <ProtectedComponent />
              </PrivateRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('PrivateRoute', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should redirect to login when user is not authenticated', async () => {
    window.history.pushState({}, '', '/protected')
    renderPrivateRoute()

    await waitFor(() => {
      expect(screen.getByText('Login Page')).toBeInTheDocument()
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument()
    })
  })

  it('should render protected content when user is authenticated', async () => {
    // Set authenticated user in localStorage
    const authenticatedUser = {
      id: '1',
      name: 'Test User',
      email: 'test@example.com'
    }
    localStorage.setItem('currentUser', JSON.stringify(authenticatedUser))

    window.history.pushState({}, '', '/protected')
    renderPrivateRoute()

    await waitFor(() => {
      expect(screen.getByText('Protected Content')).toBeInTheDocument()
      expect(screen.queryByText('Login Page')).not.toBeInTheDocument()
    })
  })

  it('should not allow access to protected route without authentication', async () => {
    window.history.pushState({}, '', '/protected')
    renderPrivateRoute()

    await waitFor(() => {
      expect(window.location.pathname).toBe('/login')
    })
  })

  it('should maintain protected route access after page refresh', async () => {
    // Simulate logged-in user
    const authenticatedUser = {
      id: '1',
      name: 'Test User',
      email: 'test@example.com'
    }
    localStorage.setItem('currentUser', JSON.stringify(authenticatedUser))

    window.history.pushState({}, '', '/protected')
    const { unmount } = renderPrivateRoute()

    await waitFor(() => {
      expect(screen.getByText('Protected Content')).toBeInTheDocument()
    })

    // Unmount and remount to simulate page refresh
    unmount()

    window.history.pushState({}, '', '/protected')
    renderPrivateRoute()

    await waitFor(() => {
      expect(screen.getByText('Protected Content')).toBeInTheDocument()
    })
  })

  it('should redirect to login after logout', async () => {
    // Start with authenticated user
    const authenticatedUser = {
      id: '1',
      name: 'Test User',
      email: 'test@example.com'
    }
    localStorage.setItem('currentUser', JSON.stringify(authenticatedUser))

    window.history.pushState({}, '', '/protected')
    const { unmount } = renderPrivateRoute()

    await waitFor(() => {
      expect(screen.getByText('Protected Content')).toBeInTheDocument()
    })

    // Simulate logout
    localStorage.removeItem('currentUser')

    unmount()
    window.history.pushState({}, '', '/protected')
    renderPrivateRoute()

    await waitFor(() => {
      expect(screen.getByText('Login Page')).toBeInTheDocument()
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument()
    })
  })
})
