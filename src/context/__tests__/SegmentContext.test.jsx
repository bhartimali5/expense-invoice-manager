import React from 'react'
import { render, renderHook, act, waitFor } from '@testing-library/react'
import { describe, test, expect, beforeEach, vi } from 'vitest'
import { SegmentProvider, SegmentContext } from '../SegmentContext'
import { DEFAULT_SEGMENTS } from '../../utils/segments'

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

// Helper to render hook with provider
const wrapper = ({ children }) => <SegmentProvider>{children}</SegmentProvider>

describe('SegmentContext', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('Initialization', () => {
    test('initializes with default segments when localStorage is empty', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      expect(result.current.segments).toHaveLength(DEFAULT_SEGMENTS.length)
      expect(result.current.segments[0]).toMatchObject({
        id: 'travel',
        name: 'Travel'
      })
    })

    test('loads segments from localStorage if available', async () => {
      const customSegments = [
        {
          id: 'custom',
          name: 'Custom Category',
          description: 'A custom test category',
          color: '#FF0000',
          icon: '🔥',
          isActive: true,
          departments: [],
          roles: [],
          sortOrder: 1
        }
      ]
      localStorage.setItem('segments', JSON.stringify(customSegments))

      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      expect(result.current.segments).toHaveLength(1)
      expect(result.current.segments[0].id).toBe('custom')
    })

    test('persists segments to localStorage when they change', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      act(() => {
        result.current.createSegment({
          name: 'New Segment',
          description: 'Test segment description'
        }, { id: 'user-1' })
      })

      const stored = JSON.parse(localStorage.getItem('segments'))
      expect(stored).toBeDefined()
      expect(stored.length).toBeGreaterThan(DEFAULT_SEGMENTS.length)
    })
  })

  describe('getAllSegments', () => {
    test('returns all segments', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      const allSegments = result.current.getAllSegments()
      expect(allSegments).toHaveLength(DEFAULT_SEGMENTS.length)
    })
  })

  describe('getActiveSegments', () => {
    test('returns only active segments', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      // Create an inactive segment
      act(() => {
        result.current.createSegment({
          name: 'Inactive Segment',
          description: 'This is inactive',
          isActive: false
        }, { id: 'user-1' })
      })

      const activeSegments = result.current.getActiveSegments()
      const inactiveSegment = activeSegments.find(s => s.name === 'Inactive Segment')
      expect(inactiveSegment).toBeUndefined()
    })
  })

  describe('getSegmentById', () => {
    test('returns segment by ID', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      const segment = result.current.getSegmentById('travel')
      expect(segment).toBeDefined()
      expect(segment.name).toBe('Travel')
    })

    test('returns undefined for non-existent ID', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      const segment = result.current.getSegmentById('non-existent')
      expect(segment).toBeUndefined()
    })
  })

  describe('getSegmentsByDepartment', () => {
    test('returns segments available to specific department', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      // Create a segment restricted to Engineering
      act(() => {
        result.current.createSegment({
          name: 'Engineering Only',
          description: 'Engineering segment',
          departments: ['Engineering']
        }, { id: 'user-1' })
      })

      const engSegments = result.current.getSegmentsByDepartment('Engineering')
      const engOnlySegment = engSegments.find(s => s.name === 'Engineering Only')
      expect(engOnlySegment).toBeDefined()

      const hrSegments = result.current.getSegmentsByDepartment('HR')
      const hrHasEngSegment = hrSegments.find(s => s.name === 'Engineering Only')
      expect(hrHasEngSegment).toBeUndefined()
    })

    test('returns segments with empty departments array for all departments', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      const segments = result.current.getSegmentsByDepartment('Engineering')
      const travelSegment = segments.find(s => s.id === 'travel')
      expect(travelSegment).toBeDefined() // Travel has empty departments array
    })
  })

  describe('getSegmentsByRole', () => {
    test('returns segments available to specific role', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      // Create a segment restricted to Manager role
      act(() => {
        result.current.createSegment({
          name: 'Manager Only',
          description: 'Manager segment',
          roles: ['Manager']
        }, { id: 'user-1' })
      })

      const managerSegments = result.current.getSegmentsByRole('Manager')
      const managerOnlySegment = managerSegments.find(s => s.name === 'Manager Only')
      expect(managerOnlySegment).toBeDefined()

      const employeeSegments = result.current.getSegmentsByRole('Employee')
      const employeeHasManagerSegment = employeeSegments.find(s => s.name === 'Manager Only')
      expect(employeeHasManagerSegment).toBeUndefined()
    })
  })

  describe('getSegmentsByAccess', () => {
    test('returns segments matching both department and role', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      // Create a segment restricted to Engineering + Manager
      act(() => {
        result.current.createSegment({
          name: 'Engineering Manager Only',
          description: 'Engineering manager segment',
          departments: ['Engineering'],
          roles: ['Manager']
        }, { id: 'user-1' })
      })

      const segments = result.current.getSegmentsByAccess('Engineering', 'Manager')
      const restrictedSegment = segments.find(s => s.name === 'Engineering Manager Only')
      expect(restrictedSegment).toBeDefined()

      const hrManagerSegments = result.current.getSegmentsByAccess('HR', 'Manager')
      const hrHasSegment = hrManagerSegments.find(s => s.name === 'Engineering Manager Only')
      expect(hrHasSegment).toBeUndefined()
    })
  })

  describe('createSegment', () => {
    test('creates a new segment successfully', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      const initialLength = result.current.segments.length

      act(() => {
        result.current.createSegment({
          name: 'New Segment',
          description: 'A brand new segment for testing'
        }, { id: 'user-1', name: 'Test User' })
      })

      expect(result.current.segments).toHaveLength(initialLength + 1)
      const newSegment = result.current.segments.find(s => s.name === 'New Segment')
      expect(newSegment).toBeDefined()
      expect(newSegment.createdBy).toBe('user-1')
    })

    test('throws error for duplicate segment name', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      act(() => {
        result.current.createSegment({
          name: 'Duplicate Test',
          description: 'First segment'
        }, { id: 'user-1' })
      })

      expect(() => {
        act(() => {
          result.current.createSegment({
            name: 'Duplicate Test',
            description: 'Second segment'
          }, { id: 'user-1' })
        })
      }).toThrow()
    })

    test('throws error for name that is too short', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      expect(() => {
        act(() => {
          result.current.createSegment({
            name: 'A',
            description: 'Description is long enough'
          }, { id: 'user-1' })
        })
      }).toThrow()
    })
  })

  describe('updateSegment', () => {
    test('updates an existing segment', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      act(() => {
        result.current.updateSegment('travel', {
          name: 'Updated Travel',
          description: 'Updated description'
        }, { id: 'user-2' })
      })

      const updatedSegment = result.current.getSegmentById('travel')
      expect(updatedSegment.name).toBe('Updated Travel')
      expect(updatedSegment.lastModifiedBy).toBe('user-2')
    })

    test('throws error when updating non-existent segment', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      expect(() => {
        act(() => {
          result.current.updateSegment('non-existent', {
            name: 'Updated'
          }, { id: 'user-1' })
        })
      }).toThrow('Segment not found')
    })
  })

  describe('deleteSegment', () => {
    test('soft deletes segment (marks as inactive)', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      // Create test segment
      act(() => {
        result.current.createSegment({
          name: 'To Be Deleted',
          description: 'This will be deleted'
        }, { id: 'user-1' })
      })

      const segmentId = result.current.segments.find(s => s.name === 'To Be Deleted').id

      act(() => {
        result.current.deleteSegment(segmentId, 'other')
      })

      const deletedSegment = result.current.getSegmentById(segmentId)
      expect(deletedSegment.isActive).toBe(false)
      expect(deletedSegment.deletedAt).toBeDefined()
    })

    test('reassigns expenses when deleting segment', async () => {
      // Mock expenses in localStorage
      const mockExpenses = [
        {
          id: 'exp-1',
          costSegments: [
            { categoryId: 'travel', categoryName: 'Travel', amount: 100 }
          ]
        }
      ]
      localStorage.setItem('expenses', JSON.stringify(mockExpenses))

      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      act(() => {
        const deleteResult = result.current.deleteSegment('travel', 'other')
        expect(deleteResult.affectedExpensesCount).toBe(1)
      })

      // Check expenses were updated
      const updatedExpenses = JSON.parse(localStorage.getItem('expenses'))
      expect(updatedExpenses[0].costSegments[0].categoryId).toBe('other')
    })
  })

  describe('toggleSegmentStatus', () => {
    test('toggles segment active status', async () => {
      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      const initialStatus = result.current.getSegmentById('travel').isActive

      act(() => {
        result.current.toggleSegmentStatus('travel')
      })

      const newStatus = result.current.getSegmentById('travel').isActive
      expect(newStatus).toBe(!initialStatus)
    })
  })

  describe('getSegmentUsageCount', () => {
    test('returns count of expenses using segment', async () => {
      const mockExpenses = [
        {
          id: 'exp-1',
          costSegments: [
            { categoryId: 'travel', categoryName: 'Travel', amount: 100 }
          ]
        },
        {
          id: 'exp-2',
          costSegments: [
            { categoryId: 'travel', categoryName: 'Travel', amount: 200 }
          ]
        },
        {
          id: 'exp-3',
          costSegments: [
            { categoryId: 'meals', categoryName: 'Meals', amount: 50 }
          ]
        }
      ]
      localStorage.setItem('expenses', JSON.stringify(mockExpenses))

      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      const travelUsage = result.current.getSegmentUsageCount('travel')
      expect(travelUsage).toBe(2)

      const mealsUsage = result.current.getSegmentUsageCount('meals')
      expect(mealsUsage).toBe(1)
    })
  })

  describe('getSegmentsWithUsage', () => {
    test('returns segments with usage counts', async () => {
      const mockExpenses = [
        {
          id: 'exp-1',
          costSegments: [
            { categoryId: 'travel', categoryName: 'Travel', amount: 100 }
          ]
        }
      ]
      localStorage.setItem('expenses', JSON.stringify(mockExpenses))

      const { result } = renderHook(() => React.useContext(SegmentContext), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      const segmentsWithUsage = result.current.getSegmentsWithUsage()
      expect(segmentsWithUsage[0]).toHaveProperty('usageCount')
      const travelSegment = segmentsWithUsage.find(s => s.id === 'travel')
      expect(travelSegment.usageCount).toBe(1)
    })
  })
})
