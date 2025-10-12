import React from 'react'
import { renderHook } from '@testing-library/react'
import { describe, test, expect, beforeEach } from 'vitest'
import { useSegments } from '../useSegments'
import { SegmentProvider } from '../../context/SegmentContext'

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

// Wrapper with SegmentProvider
const wrapper = ({ children }) => <SegmentProvider>{children}</SegmentProvider>

describe('useSegments hook', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('throws error when used outside SegmentProvider', () => {
    // Suppress console.error for this test
    const originalError = console.error
    console.error = () => {}

    expect(() => {
      renderHook(() => useSegments())
    }).toThrow('useSegments must be used within SegmentProvider')

    console.error = originalError
  })

  test('returns context when used inside SegmentProvider', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    expect(result.current).toBeDefined()
    expect(result.current).toHaveProperty('segments')
    expect(result.current).toHaveProperty('loading')
    expect(result.current).toHaveProperty('getAllSegments')
    expect(result.current).toHaveProperty('getActiveSegments')
    expect(result.current).toHaveProperty('getSegmentById')
    expect(result.current).toHaveProperty('getSegmentsByDepartment')
    expect(result.current).toHaveProperty('getSegmentsByRole')
    expect(result.current).toHaveProperty('getSegmentsByAccess')
    expect(result.current).toHaveProperty('createSegment')
    expect(result.current).toHaveProperty('updateSegment')
    expect(result.current).toHaveProperty('deleteSegment')
    expect(result.current).toHaveProperty('permanentlyDeleteSegment')
    expect(result.current).toHaveProperty('reorderSegments')
    expect(result.current).toHaveProperty('toggleSegmentStatus')
    expect(result.current).toHaveProperty('getSegmentUsageCount')
    expect(result.current).toHaveProperty('getSegmentsWithUsage')
  })

  test('getAllSegments returns array of segments', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    const segments = result.current.getAllSegments()
    expect(Array.isArray(segments)).toBe(true)
    expect(segments.length).toBeGreaterThan(0)
  })

  test('getActiveSegments returns only active segments', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    const activeSegments = result.current.getActiveSegments()
    expect(Array.isArray(activeSegments)).toBe(true)
    activeSegments.forEach(segment => {
      expect(segment.isActive).toBe(true)
    })
  })

  test('getSegmentById returns correct segment', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    const travelSegment = result.current.getSegmentById('travel')
    expect(travelSegment).toBeDefined()
    expect(travelSegment.id).toBe('travel')
    expect(travelSegment.name).toBe('Travel')
  })

  test('getSegmentById returns undefined for non-existent id', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    const segment = result.current.getSegmentById('non-existent')
    expect(segment).toBeUndefined()
  })

  test('getSegmentsByDepartment filters correctly', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    const engineeringSegments = result.current.getSegmentsByDepartment('Engineering')
    expect(Array.isArray(engineeringSegments)).toBe(true)

    engineeringSegments.forEach(segment => {
      expect(segment.isActive).toBe(true)
      // Either empty departments array or includes 'Engineering'
      expect(
        segment.departments.length === 0 || segment.departments.includes('Engineering')
      ).toBe(true)
    })
  })

  test('getSegmentsByRole filters correctly', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    const managerSegments = result.current.getSegmentsByRole('Manager')
    expect(Array.isArray(managerSegments)).toBe(true)

    managerSegments.forEach(segment => {
      expect(segment.isActive).toBe(true)
      // Either empty roles array or includes 'Manager'
      expect(
        segment.roles.length === 0 || segment.roles.includes('Manager')
      ).toBe(true)
    })
  })

  test('getSegmentsByAccess filters by both department and role', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    const segments = result.current.getSegmentsByAccess('Engineering', 'Manager')
    expect(Array.isArray(segments)).toBe(true)

    segments.forEach(segment => {
      expect(segment.isActive).toBe(true)

      const hasDepartmentAccess =
        segment.departments.length === 0 || segment.departments.includes('Engineering')
      const hasRoleAccess =
        segment.roles.length === 0 || segment.roles.includes('Manager')

      expect(hasDepartmentAccess).toBe(true)
      expect(hasRoleAccess).toBe(true)
    })
  })

  test('getSegmentUsageCount returns number', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    const usageCount = result.current.getSegmentUsageCount('travel')
    expect(typeof usageCount).toBe('number')
    expect(usageCount).toBeGreaterThanOrEqual(0)
  })

  test('getSegmentsWithUsage returns segments with usage counts', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    const segmentsWithUsage = result.current.getSegmentsWithUsage()
    expect(Array.isArray(segmentsWithUsage)).toBe(true)

    segmentsWithUsage.forEach(segment => {
      expect(segment).toHaveProperty('usageCount')
      expect(typeof segment.usageCount).toBe('number')
    })
  })

  test('provides functions that are callable', () => {
    const { result } = renderHook(() => useSegments(), { wrapper })

    expect(typeof result.current.createSegment).toBe('function')
    expect(typeof result.current.updateSegment).toBe('function')
    expect(typeof result.current.deleteSegment).toBe('function')
    expect(typeof result.current.permanentlyDeleteSegment).toBe('function')
    expect(typeof result.current.reorderSegments).toBe('function')
    expect(typeof result.current.toggleSegmentStatus).toBe('function')
  })
})
