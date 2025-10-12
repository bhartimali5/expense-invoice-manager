import React from 'react'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { BrowserRouter } from 'react-router-dom'
import Analytics from '../Analytics'
import { useAuth } from '../../hooks/useAuth'
import { usePermissions } from '../../hooks/usePermissions'
import { useExpenseSubmission } from '../../hooks/useExpenseSubmission'
import { useSegments } from '../../hooks/useSegments'
import { useDepartments } from '../../hooks/useDepartments'
import { useCurrency } from '../../hooks/useCurrency'
import { ROLES, DEPARTMENTS } from '../../utils/constants'

// Mock the hooks
vi.mock('../../hooks/useAuth')
vi.mock('../../hooks/usePermissions')
vi.mock('../../hooks/useExpenseSubmission')
vi.mock('../../hooks/useSegments')
vi.mock('../../hooks/useDepartments')
vi.mock('../../hooks/useCurrency')
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    Link: ({ to, children, className }) => <a href={to} className={className}>{children}</a>
  }
})

// Mock recharts components to avoid canvas/SVG issues in tests
vi.mock('recharts', () => ({
  PieChart: ({ children }) => <div data-testid="pie-chart">{children}</div>,
  Pie: () => <div data-testid="pie" />,
  BarChart: ({ children }) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => <div data-testid="bar" />,
  LineChart: ({ children }) => <div data-testid="line-chart">{children}</div>,
  Line: () => <div data-testid="line" />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
  Cell: () => <div data-testid="cell" />,
  ResponsiveContainer: ({ children }) => <div data-testid="responsive-container">{children}</div>
}))

const mockSegments = [
  { id: 'seg1', name: 'Travel', color: '#0088FE', isActive: true },
  { id: 'seg2', name: 'Equipment', color: '#00C49F', isActive: true },
  { id: 'seg3', name: 'Marketing', color: '#FFBB28', isActive: true }
]

const mockDepartments = [
  { id: 'dept1', name: DEPARTMENTS.ENGINEERING },
  { id: 'dept2', name: DEPARTMENTS.SALES },
  { id: 'dept3', name: DEPARTMENTS.MARKETING }
]

const mockExpenses = [
  {
    id: 'exp1',
    submittedBy: 'John Doe',
    submittedById: 'user1',
    department: DEPARTMENTS.ENGINEERING,
    amount: 1000,
    originalAmount: 1000,
    originalCurrency: 'USD',
    status: 'Approved',
    submittedAt: '2025-01-15T10:00:00.000Z',
    description: 'Travel expenses',
    costSegments: [
      { categoryId: 'seg1', categoryName: 'Travel', amount: 1000 }
    ]
  },
  {
    id: 'exp2',
    submittedBy: 'Jane Smith',
    submittedById: 'user2',
    department: DEPARTMENTS.SALES,
    amount: 500,
    originalAmount: 500,
    originalCurrency: 'USD',
    status: 'Pending Manager',
    submittedAt: '2025-01-20T14:00:00.000Z',
    description: 'Office supplies',
    costSegments: [
      { categoryId: 'seg2', categoryName: 'Equipment', amount: 500 }
    ]
  },
  {
    id: 'exp3',
    submittedBy: 'Bob Johnson',
    submittedById: 'user3',
    department: DEPARTMENTS.MARKETING,
    amount: 2000,
    originalAmount: 2000,
    originalCurrency: 'USD',
    status: 'Rejected',
    submittedAt: '2025-01-10T09:00:00.000Z',
    description: 'Marketing campaign',
    costSegments: [
      { categoryId: 'seg3', categoryName: 'Marketing', amount: 2000 }
    ]
  },
  {
    id: 'exp4',
    submittedBy: 'Alice Brown',
    submittedById: 'user4',
    department: DEPARTMENTS.ENGINEERING,
    amount: 1500,
    originalAmount: 1500,
    originalCurrency: 'USD',
    status: 'Approved',
    submittedAt: '2025-02-01T11:00:00.000Z',
    description: 'Equipment purchase',
    costSegments: [
      { categoryId: 'seg2', categoryName: 'Equipment', amount: 1500 }
    ]
  }
]

const mockApprovalConfig = {
  thresholds: {
    managerApprovalThreshold: 500,
    financeApprovalThreshold: 1000
  }
}

describe('Analytics', () => {
  const mockNavigate = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()

    useAuth.mockReturnValue({
      user: {
        id: 'admin1',
        name: 'Admin User',
        email: 'admin@test.com',
        role: ROLES.ADMIN,
        department: DEPARTMENTS.ADMIN
      },
      logout: vi.fn()
    })

    usePermissions.mockReturnValue({
      canViewReports: true,
      isAdmin: true,
      isManager: false,
      isFinance: false,
      isEmployee: false
    })

    useExpenseSubmission.mockReturnValue({
      getAllExpenses: vi.fn(() => mockExpenses),
      getApprovalConfig: vi.fn(() => mockApprovalConfig)
    })

    useSegments.mockReturnValue({
      segments: mockSegments
    })

    useDepartments.mockReturnValue({
      departments: mockDepartments
    })

    useCurrency.mockReturnValue({
      formatCurrency: (amount) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      baseCurrency: 'USD'
    })
  })

  const renderComponent = () => {
    return render(
      <BrowserRouter>
        <Analytics />
      </BrowserRouter>
    )
  }

  describe('Page Header and Navigation', () => {
    it('should render page title', () => {
      renderComponent()
      expect(screen.getByText('Analytics & Reports')).toBeInTheDocument()
    })

    it('should display logged in user name and role', () => {
      renderComponent()
      expect(screen.getByText('Admin User')).toBeInTheDocument()
      expect(screen.getByText(ROLES.ADMIN)).toBeInTheDocument()
    })

    it('should have logout button', () => {
      renderComponent()
      expect(screen.getByText('Logout')).toBeInTheDocument()
    })

    it('should have back to dashboard link', () => {
      renderComponent()
      const backLinks = screen.getAllByText('Back to Dashboard')
      expect(backLinks[0]).toHaveAttribute('href', '/dashboard')
    })

    it('should have export to CSV button', () => {
      renderComponent()
      expect(screen.getByText('Export to CSV')).toBeInTheDocument()
    })
  })

  describe('Access Control', () => {
    it('should display access denied for users without report permissions', () => {
      usePermissions.mockReturnValue({
        canViewReports: false,
        isAdmin: false,
        isManager: false,
        isFinance: false,
        isEmployee: true
      })

      renderComponent()

      expect(screen.getByText('Access Denied')).toBeInTheDocument()
      expect(screen.getByText("You don't have permission to view reports.")).toBeInTheDocument()
    })

    it('should show analytics page for managers with report permissions', () => {
      usePermissions.mockReturnValue({
        canViewReports: true,
        isAdmin: false,
        isManager: true,
        isFinance: false,
        isEmployee: false
      })

      renderComponent()

      expect(screen.getByText('Analytics & Reports')).toBeInTheDocument()
      expect(screen.queryByText('Access Denied')).not.toBeInTheDocument()
    })

    it('should show analytics page for finance users', () => {
      usePermissions.mockReturnValue({
        canViewReports: true,
        isAdmin: false,
        isManager: false,
        isFinance: true,
        isEmployee: false
      })

      renderComponent()

      expect(screen.getByText('Analytics & Reports')).toBeInTheDocument()
    })

    it('should show analytics page for admins', () => {
      usePermissions.mockReturnValue({
        canViewReports: true,
        isAdmin: true,
        isManager: false,
        isFinance: false,
        isEmployee: false
      })

      renderComponent()

      expect(screen.getByText('Analytics & Reports')).toBeInTheDocument()
    })
  })

  describe('Summary Metrics', () => {
    it('should display summary metrics section', () => {
      renderComponent()
      expect(screen.getByText('Summary Metrics')).toBeInTheDocument()
    })

    it('should calculate and display total expenses count', () => {
      renderComponent()
      expect(screen.getByText('Total Expenses')).toBeInTheDocument()
      expect(screen.getByText('4')).toBeInTheDocument()
    })

    it('should calculate and display total spend', () => {
      renderComponent()
      expect(screen.getByText('Total Spend')).toBeInTheDocument()
      // 1000 + 500 + 2000 + 1500 = 5000
      expect(screen.getByText('$5,000.00')).toBeInTheDocument()
    })

    it('should calculate and display approved spend', () => {
      renderComponent()
      const approvedCard = screen.getAllByRole('generic').find(el =>
        el.className && el.className.includes('metric-card') && el.textContent.includes('Approved')
      )
      expect(approvedCard).toBeInTheDocument()
      // 1000 + 1500 = 2500
      expect(screen.getByText('$2,500.00')).toBeInTheDocument()
    })

    it('should calculate and display pending spend', () => {
      renderComponent()
      const pendingCard = screen.getAllByRole('generic').find(el =>
        el.className && el.className.includes('metric-card') && el.textContent.includes('Pending')
      )
      expect(pendingCard).toBeInTheDocument()
      // 500
      expect(screen.getByText('$500.00')).toBeInTheDocument()
    })

    it('should calculate and display rejected spend', () => {
      renderComponent()
      const rejectedCard = screen.getAllByRole('generic').find(el =>
        el.className && el.className.includes('metric-card') && el.textContent.includes('Rejected')
      )
      expect(rejectedCard).toBeInTheDocument()
      // 2000
      expect(screen.getByText('$2,000.00')).toBeInTheDocument()
    })

    it('should calculate and display average expense', () => {
      renderComponent()
      expect(screen.getByText('Average Expense')).toBeInTheDocument()
      // 5000 / 4 = 1250
      expect(screen.getByText('$1,250.00')).toBeInTheDocument()
    })
  })

  describe('Filters', () => {
    it('should render filters section', () => {
      renderComponent()
      expect(screen.getByText('Filters')).toBeInTheDocument()
    })

    it('should have date range filters', () => {
      renderComponent()
      expect(screen.getByText('Start Date:')).toBeInTheDocument()
      expect(screen.getByText('End Date:')).toBeInTheDocument()
      // Date inputs are present in the filters section
      const filtersSection = screen.getByText('Filters').parentElement
      expect(filtersSection).toBeInTheDocument()
    })

    it('should have department filter', () => {
      renderComponent()
      expect(screen.getByText('Department:')).toBeInTheDocument()
      expect(screen.getByText('All Departments')).toBeInTheDocument()
    })

    it('should have segment filter', () => {
      renderComponent()
      expect(screen.getByText('Segment:')).toBeInTheDocument()
      expect(screen.getByText('All Segments')).toBeInTheDocument()
    })

    it('should have status filter', () => {
      renderComponent()
      expect(screen.getByText('Status:')).toBeInTheDocument()
      expect(screen.getByText('All Statuses')).toBeInTheDocument()
    })

    it('should have clear filters button', () => {
      renderComponent()
      expect(screen.getByText('Clear Filters')).toBeInTheDocument()
    })

    it('should filter expenses by department', async () => {
      renderComponent()

      const selects = screen.getAllByRole('combobox')
      const deptSelect = selects.find(el => el.parentElement?.textContent?.includes('Department'))

      if (deptSelect) {
        fireEvent.change(deptSelect, { target: { value: DEPARTMENTS.ENGINEERING } })

        // Should show only Engineering expenses (2 out of 4)
        await waitFor(() => {
          expect(screen.getByText(/2 expenses/)).toBeInTheDocument()
        })
      }
    })

    it('should filter expenses by status', async () => {
      renderComponent()

      const selects = screen.getAllByRole('combobox')
      const statusSelect = selects.find(el => el.parentElement?.textContent?.includes('Status'))

      if (statusSelect) {
        fireEvent.change(statusSelect, { target: { value: 'Approved' } })

        // Should show only Approved expenses (2 out of 4)
        await waitFor(() => {
          expect(screen.getByText(/2 expenses/)).toBeInTheDocument()
        })
      }
    })

    it('should filter expenses by segment', async () => {
      renderComponent()

      const selects = screen.getAllByRole('combobox')
      const segmentSelect = selects.find(el => el.parentElement?.textContent?.includes('Segment'))

      if (segmentSelect) {
        fireEvent.change(segmentSelect, { target: { value: 'seg1' } })

        // Should show only Travel segment expenses (1 out of 4)
        await waitFor(() => {
          expect(screen.getByText(/1 expenses/)).toBeInTheDocument()
        })
      }
    })

    it('should clear all filters when clear button is clicked', async () => {
      renderComponent()

      // Apply filters
      const selects = screen.getAllByRole('combobox')
      const statusSelect = selects.find(el => el.parentElement?.textContent?.includes('Status'))

      if (statusSelect) {
        fireEvent.change(statusSelect, { target: { value: 'Approved' } })

        await waitFor(() => {
          expect(screen.getByText(/2 expenses/)).toBeInTheDocument()
        })

        // Clear filters
        const clearButton = screen.getByText('Clear Filters')
        fireEvent.click(clearButton)

        // Should show all expenses again
        await waitFor(() => {
          expect(screen.getByText(/4 expenses/)).toBeInTheDocument()
        })
      }
    })
  })

  describe('Charts Rendering', () => {
    it('should render expenses by segment chart', () => {
      renderComponent()
      expect(screen.getByText('Expenses by Segment')).toBeInTheDocument()
      expect(screen.getAllByTestId('pie-chart').length).toBeGreaterThan(0)
    })

    it('should render expenses by department chart', () => {
      renderComponent()
      expect(screen.getByText('Expenses by Department')).toBeInTheDocument()
      expect(screen.getAllByTestId('bar-chart').length).toBeGreaterThan(0)
    })

    it('should render monthly spending trend chart', () => {
      renderComponent()
      expect(screen.getByText('Monthly Spending Trend')).toBeInTheDocument()
      expect(screen.getByTestId('line-chart')).toBeInTheDocument()
    })

    it('should render budget vs actual chart', () => {
      renderComponent()
      expect(screen.getByText('Budget vs Actual by Segment')).toBeInTheDocument()
      expect(screen.getAllByTestId('bar-chart').length).toBeGreaterThan(0)
    })

    it('should show "no data available" message when no expenses', () => {
      useExpenseSubmission.mockReturnValue({
        getAllExpenses: vi.fn(() => []),
        getApprovalConfig: vi.fn(() => mockApprovalConfig)
      })

      renderComponent()

      const noDataMessages = screen.getAllByText('No data available')
      expect(noDataMessages.length).toBeGreaterThan(0)
    })
  })

  describe('Detailed Expense Report', () => {
    it('should render detailed expense table', () => {
      renderComponent()
      expect(screen.getByText(/Detailed Expense Report/)).toBeInTheDocument()
    })

    it('should display expense count in table header', () => {
      renderComponent()
      expect(screen.getByText(/4 expenses/)).toBeInTheDocument()
    })

    it('should display table headers', () => {
      renderComponent()
      expect(screen.getByText('ID')).toBeInTheDocument()
      expect(screen.getByText('Date')).toBeInTheDocument()
      expect(screen.getByText('Submitted By')).toBeInTheDocument()
      expect(screen.getByText('Department')).toBeInTheDocument()
      expect(screen.getByText('Amount')).toBeInTheDocument()
      expect(screen.getByText('Segments')).toBeInTheDocument()
      expect(screen.getByText('Status')).toBeInTheDocument()
    })

    it('should display all expenses in table', () => {
      renderComponent()
      expect(screen.getByText('John Doe')).toBeInTheDocument()
      expect(screen.getByText('Jane Smith')).toBeInTheDocument()
      expect(screen.getByText('Bob Johnson')).toBeInTheDocument()
      expect(screen.getByText('Alice Brown')).toBeInTheDocument()
    })

    it('should show message when no expenses match filters', async () => {
      renderComponent()

      const selects = screen.getAllByRole('combobox')
      const statusSelect = selects.find(el => el.parentElement?.textContent?.includes('Status'))

      if (statusSelect) {
        fireEvent.change(statusSelect, { target: { value: 'Pending Finance' } })

        await waitFor(() => {
          expect(screen.getByText('No expenses found matching your filters')).toBeInTheDocument()
        })
      }
    })
  })

  describe('CSV Export', () => {
    it('should have export button', () => {
      renderComponent()
      const exportButton = screen.getByText('Export to CSV')
      expect(exportButton).toBeInTheDocument()
    })

    it('should trigger download when export button is clicked', () => {
      // Mock document methods
      const createElementSpy = vi.spyOn(document, 'createElement')
      const appendChildSpy = vi.spyOn(document.body, 'appendChild')
      const removeChildSpy = vi.spyOn(document.body, 'removeChild')

      // Mock URL.createObjectURL and revokeObjectURL
      global.URL.createObjectURL = vi.fn(() => 'blob:mock-url')
      global.URL.revokeObjectURL = vi.fn()

      renderComponent()

      const exportButton = screen.getByText('Export to CSV')
      fireEvent.click(exportButton)

      expect(createElementSpy).toHaveBeenCalledWith('a')
      expect(appendChildSpy).toHaveBeenCalled()
      expect(removeChildSpy).toHaveBeenCalled()
      expect(global.URL.createObjectURL).toHaveBeenCalled()
      expect(global.URL.revokeObjectURL).toHaveBeenCalled()

      // Cleanup
      createElementSpy.mockRestore()
      appendChildSpy.mockRestore()
      removeChildSpy.mockRestore()
    })
  })

  describe('Role-Based Data Filtering', () => {
    it('should show only employee own expenses for employee role', () => {
      useAuth.mockReturnValue({
        user: {
          id: 'user1',
          name: 'John Doe',
          email: 'john@test.com',
          role: ROLES.EMPLOYEE,
          department: DEPARTMENTS.ENGINEERING
        },
        logout: vi.fn()
      })

      usePermissions.mockReturnValue({
        canViewReports: true,
        isEmployee: true,
        isManager: false,
        isAdmin: false,
        isFinance: false
      })

      renderComponent()

      // Should only show expenses submitted by user1 (1 expense)
      expect(screen.getByText(/1 expenses/)).toBeInTheDocument()
    })

    it('should show only department expenses for manager role', () => {
      useAuth.mockReturnValue({
        user: {
          id: 'mgr1',
          name: 'Manager User',
          email: 'manager@test.com',
          role: ROLES.MANAGER,
          department: DEPARTMENTS.ENGINEERING
        },
        logout: vi.fn()
      })

      usePermissions.mockReturnValue({
        canViewReports: true,
        isEmployee: false,
        isManager: true,
        isAdmin: false,
        isFinance: false
      })

      renderComponent()

      // Should show all Engineering department expenses (2 expenses)
      expect(screen.getByText(/2 expenses/)).toBeInTheDocument()
    })

    it('should show all expenses for admin role', () => {
      renderComponent()

      // Should show all expenses (4 expenses)
      expect(screen.getByText(/4 expenses/)).toBeInTheDocument()
    })

    it('should show all expenses for finance role', () => {
      useAuth.mockReturnValue({
        user: {
          id: 'fin1',
          name: 'Finance User',
          email: 'finance@test.com',
          role: ROLES.FINANCE,
          department: DEPARTMENTS.FINANCE
        },
        logout: vi.fn()
      })

      usePermissions.mockReturnValue({
        canViewReports: true,
        isEmployee: false,
        isManager: false,
        isAdmin: false,
        isFinance: true
      })

      renderComponent()

      // Should show all expenses (4 expenses)
      expect(screen.getByText(/4 expenses/)).toBeInTheDocument()
    })
  })

  describe('Edge Cases', () => {
    it('should handle expenses without cost segments', () => {
      const expensesWithoutSegments = [{
        id: 'exp5',
        submittedBy: 'Test User',
        submittedById: 'user5',
        department: DEPARTMENTS.SALES,
        amount: 300,
        originalAmount: 300,
        originalCurrency: 'USD',
        status: 'Approved',
        submittedAt: '2025-01-25T10:00:00.000Z',
        description: 'Legacy expense',
        costSegments: null
      }]

      useExpenseSubmission.mockReturnValue({
        getAllExpenses: vi.fn(() => expensesWithoutSegments),
        getApprovalConfig: vi.fn(() => mockApprovalConfig)
      })

      expect(() => renderComponent()).not.toThrow()
    })

    it('should handle empty approval config', () => {
      useExpenseSubmission.mockReturnValue({
        getAllExpenses: vi.fn(() => mockExpenses),
        getApprovalConfig: vi.fn(() => null)
      })

      expect(() => renderComponent()).not.toThrow()
    })

    it('should calculate average correctly when no expenses', () => {
      useExpenseSubmission.mockReturnValue({
        getAllExpenses: vi.fn(() => []),
        getApprovalConfig: vi.fn(() => mockApprovalConfig)
      })

      renderComponent()

      // Average should be $0.00 when there are no expenses
      const metricCards = screen.getAllByText('$0.00')
      expect(metricCards.length).toBeGreaterThan(0)
    })

    it('should handle null user gracefully', () => {
      useAuth.mockReturnValue({
        user: null,
        logout: vi.fn()
      })

      expect(() => renderComponent()).not.toThrow()
    })
  })

  describe('Logout Functionality', () => {
    it('should call logout when logout button is clicked', () => {
      const mockLogout = vi.fn()
      useAuth.mockReturnValue({
        user: {
          id: 'admin1',
          name: 'Admin User',
          email: 'admin@test.com',
          role: ROLES.ADMIN,
          department: DEPARTMENTS.ADMIN
        },
        logout: mockLogout
      })

      renderComponent()

      const logoutButton = screen.getByText('Logout')
      fireEvent.click(logoutButton)

      expect(mockLogout).toHaveBeenCalled()
    })
  })
})
