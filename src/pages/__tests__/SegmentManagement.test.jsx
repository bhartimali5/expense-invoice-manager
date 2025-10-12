import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { BrowserRouter } from 'react-router-dom'
import SegmentManagement from '../SegmentManagement'
import { SegmentProvider } from '../../context/SegmentContext'
import { AuthProvider } from '../../context/AuthContext'
import { DepartmentProvider } from '../../context/DepartmentContext'

// Mock useNavigate
const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate
  }
})

// Mock localStorage
const localStorageMock = (() => {
  let store = {}
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString()
    },
    removeItem: (key) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    }
  }
})()

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
})

// Test wrapper with all providers
const TestWrapper = ({ children }) => {
  // Set up a test admin user
  localStorage.setItem('currentUser', JSON.stringify({
    id: 'admin-1',
    email: 'admin@test.com',
    name: 'Admin User',
    role: 'Admin',
    department: 'IT'
  }))

  // Set up test departments
  localStorage.setItem('departments', JSON.stringify([
    { id: 'dept-1', name: 'Engineering', code: 'ENG' },
    { id: 'dept-2', name: 'Marketing', code: 'MKT' },
    { id: 'dept-3', name: 'Sales', code: 'SAL' }
  ]))

  return (
    <BrowserRouter>
      <AuthProvider>
        <DepartmentProvider>
          <SegmentProvider>
            {children}
          </SegmentProvider>
        </DepartmentProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('SegmentManagement', () => {
  beforeEach(() => {
    localStorage.clear()
    mockNavigate.mockClear()
  })

  describe('Page Rendering', () => {
    test('renders page header and subtitle', () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      expect(screen.getByText('Segment Management')).toBeInTheDocument()
      expect(screen.getByText(/Create and manage cost categories/)).toBeInTheDocument()
    })

    test('renders info card about segments', () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      expect(screen.getByText('About Segments')).toBeInTheDocument()
      expect(screen.getByText(/help employees allocate expenses/)).toBeInTheDocument()
    })

    test('renders search input', () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const searchInput = screen.getByPlaceholderText('Search segments...')
      expect(searchInput).toBeInTheDocument()
    })

    test('renders filter dropdown', () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const filterSelect = screen.getByRole('combobox')
      expect(filterSelect).toBeInTheDocument()
      expect(screen.getByText('All Segments')).toBeInTheDocument()
    })

    test('renders create button', () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      expect(createButton).toBeInTheDocument()
    })

    test('renders back to dashboard button', () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const backButton = screen.getByText('Back to Dashboard')
      expect(backButton).toBeInTheDocument()
    })

    test('navigates to dashboard when back button clicked', () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const backButton = screen.getByText('Back to Dashboard')
      fireEvent.click(backButton)
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    })
  })

  describe('Default Segments Display', () => {
    test('renders default segments in grid', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
      })

      expect(screen.getByText('Meals & Entertainment')).toBeInTheDocument()
      expect(screen.getByText('Office Supplies')).toBeInTheDocument()
    })

    test('displays segment icons and colors', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        const segmentCards = screen.getAllByText(/Travel|Meals|Supplies/)
        expect(segmentCards.length).toBeGreaterThan(0)
      })
    })

    test('shows usage count for segments', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        const usageElements = screen.getAllByText(/0 expenses/)
        expect(usageElements.length).toBeGreaterThan(0)
      })
    })
  })

  describe('Search Functionality', () => {
    test('filters segments by search term', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
      })

      const searchInput = screen.getByPlaceholderText('Search segments...')
      fireEvent.change(searchInput, { target: { value: 'travel' } })

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
        expect(screen.queryByText('Meals & Entertainment')).not.toBeInTheDocument()
      })
    })

    test('shows empty state when search has no results', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
      })

      const searchInput = screen.getByPlaceholderText('Search segments...')
      fireEvent.change(searchInput, { target: { value: 'nonexistent' } })

      await waitFor(() => {
        expect(screen.getByText('No segments found')).toBeInTheDocument()
        expect(screen.getByText('Try adjusting your search')).toBeInTheDocument()
      })
    })
  })

  describe('Filter Functionality', () => {
    test('filters to show active segments only', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
      })

      const filterSelect = screen.getByRole('combobox')
      fireEvent.change(filterSelect, { target: { value: 'active' } })

      // All default segments are active, so they should all still be visible
      expect(screen.getByText('Travel')).toBeInTheDocument()
    })
  })

  describe('Create Segment Modal', () => {
    test('opens create form when create button clicked', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      expect(screen.getByLabelText(/Segment Name/)).toBeInTheDocument()
      expect(screen.getByLabelText(/Description/)).toBeInTheDocument()
    })

    test('closes modal when cancel button clicked', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      const cancelButton = screen.getByText('Cancel')
      fireEvent.click(cancelButton)

      await waitFor(() => {
        expect(screen.queryByText('Create New Segment')).not.toBeInTheDocument()
      })
    })

    test('closes modal when backdrop clicked', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      const backdrop = document.querySelector('.modal-backdrop')
      fireEvent.click(backdrop)

      await waitFor(() => {
        expect(screen.queryByText('Create New Segment')).not.toBeInTheDocument()
      })
    })
  })

  describe('Form Validation', () => {
    test('shows error for name too short', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      const nameInput = screen.getByLabelText(/Segment Name/)
      const descriptionInput = screen.getByLabelText(/Description/)

      fireEvent.change(nameInput, { target: { value: 'A' } })
      fireEvent.change(descriptionInput, { target: { value: 'Valid description here' } })

      const submitButton = screen.getByText('Create Segment')
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/must be at least 2 characters/)).toBeInTheDocument()
      })
    })

    test('shows error for description too short', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      const nameInput = screen.getByLabelText(/Segment Name/)
      const descriptionInput = screen.getByLabelText(/Description/)

      fireEvent.change(nameInput, { target: { value: 'Valid Name' } })
      fireEvent.change(descriptionInput, { target: { value: 'Short' } })

      const submitButton = screen.getByText('Create Segment')
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/must be at least 10 characters/)).toBeInTheDocument()
      })
    })
  })

  describe('Create Segment', () => {
    test('creates new segment successfully', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      const nameInput = screen.getByLabelText(/Segment Name/)
      const descriptionInput = screen.getByLabelText(/Description/)

      fireEvent.change(nameInput, { target: { value: 'Test Segment' } })
      fireEvent.change(descriptionInput, { target: { value: 'This is a test segment description' } })

      const submitButton = screen.getByText('Create Segment')
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText('Segment created successfully!')).toBeInTheDocument()
      })

      // Modal should close
      await waitFor(() => {
        expect(screen.queryByText('Create New Segment')).not.toBeInTheDocument()
      })

      // New segment should appear in list
      expect(screen.getByText('Test Segment')).toBeInTheDocument()
    })

    test('displays character count for description', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      const descriptionInput = screen.getByLabelText(/Description/)
      fireEvent.change(descriptionInput, { target: { value: 'Test description' } })

      expect(screen.getByText('16 characters')).toBeInTheDocument()
    })
  })

  describe('Edit Segment', () => {
    test('opens edit form when edit button clicked', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
      })

      // Find and click edit button (emoji button)
      const editButtons = screen.getAllByTitle('Edit')
      fireEvent.click(editButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Edit Segment')).toBeInTheDocument()
      })

      // Form should be pre-filled
      const nameInput = screen.getByLabelText(/Segment Name/)
      expect(nameInput).toHaveValue('Travel')
    })

    test('updates segment successfully', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
      })

      const editButtons = screen.getAllByTitle('Edit')
      fireEvent.click(editButtons[0])

      await waitFor(() => {
        expect(screen.getByText('Edit Segment')).toBeInTheDocument()
      })

      const nameInput = screen.getByLabelText(/Segment Name/)
      fireEvent.change(nameInput, { target: { value: 'Updated Travel' } })

      const updateButton = screen.getByText('Update Segment')
      fireEvent.click(updateButton)

      await waitFor(() => {
        expect(screen.getByText('Segment updated successfully!')).toBeInTheDocument()
      })

      expect(screen.getByText('Updated Travel')).toBeInTheDocument()
    })
  })

  describe('Toggle Segment Status', () => {
    test('toggles segment active status', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
      })

      // Find and click toggle status button
      const toggleButtons = screen.getAllByTitle(/Deactivate|Activate/)
      const initialButtonsCount = toggleButtons.length

      fireEvent.click(toggleButtons[0])

      await waitFor(() => {
        expect(screen.getByText(/deactivated successfully/)).toBeInTheDocument()
      })
    })
  })

  describe('Delete Segment', () => {
    test('opens delete confirmation dialog', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
      })

      const deleteButtons = screen.getAllByTitle('Delete')
      fireEvent.click(deleteButtons[0])

      await waitFor(() => {
        expect(screen.getAllByText('Delete Segment').length).toBeGreaterThan(0)
        expect(screen.getByText(/Are you sure you want to delete/)).toBeInTheDocument()
      })
    })

    test('closes delete dialog when cancel clicked', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
      })

      const deleteButtons = screen.getAllByTitle('Delete')
      fireEvent.click(deleteButtons[0])

      await waitFor(() => {
        expect(screen.getByText(/Are you sure you want to delete/)).toBeInTheDocument()
      })

      const cancelButtons = screen.getAllByText('Cancel')
      // Click the cancel button in the delete dialog (should be the last one)
      fireEvent.click(cancelButtons[cancelButtons.length - 1])

      await waitFor(() => {
        expect(screen.queryByText(/Are you sure you want to delete/)).not.toBeInTheDocument()
      })
    })

    test('deletes segment successfully', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Travel')).toBeInTheDocument()
      })

      const deleteButtons = screen.getAllByTitle('Delete')
      fireEvent.click(deleteButtons[0])

      await waitFor(() => {
        expect(screen.getByText(/Are you sure you want to delete/)).toBeInTheDocument()
      })

      // Find the button with class btn-reject (the confirm delete button)
      const confirmButton = document.querySelector('.btn-reject')
      fireEvent.click(confirmButton)

      await waitFor(() => {
        expect(screen.getByText(/Segment deleted/)).toBeInTheDocument()
      })
    })
  })

  describe('Department Access Control', () => {
    test('displays department checkboxes in create form', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      expect(screen.getByText('Department Access')).toBeInTheDocument()
      // Check that departments are displayed (there might be multiple due to existing segments)
      const engineeringElements = screen.getAllByText('Engineering')
      expect(engineeringElements.length).toBeGreaterThan(0)

      const marketingElements = screen.getAllByText('Marketing')
      expect(marketingElements.length).toBeGreaterThan(0)
    })

    test('allows selecting multiple departments', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      const checkboxes = screen.getAllByRole('checkbox')
      const engCheckbox = checkboxes.find(cb => cb.nextSibling?.textContent === 'Engineering')
      const mktCheckbox = checkboxes.find(cb => cb.nextSibling?.textContent === 'Marketing')

      fireEvent.click(engCheckbox)
      fireEvent.click(mktCheckbox)

      expect(engCheckbox).toBeChecked()
      expect(mktCheckbox).toBeChecked()
    })
  })

  describe('Role Access Control', () => {
    test('displays role checkboxes in create form', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      expect(screen.getByText('Role Access')).toBeInTheDocument()
      expect(screen.getByText('Admin')).toBeInTheDocument()
      expect(screen.getByText('Manager')).toBeInTheDocument()
    })
  })

  describe('Color and Icon Selection', () => {
    test('displays color picker with swatches', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      const colorInput = screen.getByLabelText('Color')
      expect(colorInput).toBeInTheDocument()
      expect(colorInput).toHaveAttribute('type', 'color')

      // Color swatches should be present
      const colorSwatches = document.querySelectorAll('.color-swatch')
      expect(colorSwatches.length).toBeGreaterThan(0)
    })

    test('displays icon selector', async () => {
      render(
        <TestWrapper>
          <SegmentManagement />
        </TestWrapper>
      )

      const createButton = screen.getByText('+ Create New Segment')
      fireEvent.click(createButton)

      await waitFor(() => {
        expect(screen.getByText('Create New Segment')).toBeInTheDocument()
      })

      const iconSelect = screen.getByLabelText('Icon')
      expect(iconSelect).toBeInTheDocument()
    })
  })
})
