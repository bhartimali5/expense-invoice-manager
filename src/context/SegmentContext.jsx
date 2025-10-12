import React, { createContext, useState, useEffect } from 'react'
import { DEFAULT_SEGMENTS, validateSegment, generateSegmentId } from '../utils/segments'

export const SegmentContext = createContext()

export const SegmentProvider = ({ children }) => {
  const [segments, setSegments] = useState([])
  const [loading, setLoading] = useState(true)

  // Load segments from localStorage on mount
  useEffect(() => {
    const storedSegments = localStorage.getItem('segments')

    if (storedSegments) {
      try {
        const parsed = JSON.parse(storedSegments)
        setSegments(parsed)
      } catch (error) {
        console.error('Error loading segments:', error)
        // Initialize with defaults if parsing fails
        setSegments(DEFAULT_SEGMENTS)
        localStorage.setItem('segments', JSON.stringify(DEFAULT_SEGMENTS))
      }
    } else {
      // First time - initialize with default segments
      setSegments(DEFAULT_SEGMENTS)
      localStorage.setItem('segments', JSON.stringify(DEFAULT_SEGMENTS))
    }

    setLoading(false)
  }, [])

  // Persist segments to localStorage whenever they change
  useEffect(() => {
    if (!loading && segments.length > 0) {
      localStorage.setItem('segments', JSON.stringify(segments))
    }
  }, [segments, loading])

  /**
   * Get all segments
   */
  const getAllSegments = () => {
    return segments
  }

  /**
   * Get active segments only
   */
  const getActiveSegments = () => {
    return segments.filter(s => s.isActive)
  }

  /**
   * Get segment by ID
   */
  const getSegmentById = (segmentId) => {
    return segments.find(s => s.id === segmentId)
  }

  /**
   * Get segments filtered by department
   */
  const getSegmentsByDepartment = (department) => {
    return segments.filter(segment => {
      if (!segment.isActive) return false
      return segment.departments.length === 0 || segment.departments.includes(department)
    })
  }

  /**
   * Get segments filtered by role
   */
  const getSegmentsByRole = (role) => {
    return segments.filter(segment => {
      if (!segment.isActive) return false
      return segment.roles.length === 0 || segment.roles.includes(role)
    })
  }

  /**
   * Get segments filtered by both department and role
   */
  const getSegmentsByAccess = (department, role) => {
    return segments.filter(segment => {
      if (!segment.isActive) return false

      const hasDepartmentAccess =
        segment.departments.length === 0 || segment.departments.includes(department)

      const hasRoleAccess =
        segment.roles.length === 0 || segment.roles.includes(role)

      return hasDepartmentAccess && hasRoleAccess
    }).sort((a, b) => a.sortOrder - b.sortOrder)
  }

  /**
   * Create a new segment
   */
  const createSegment = (segmentData, currentUser) => {
    // Validate segment
    const validation = validateSegment(segmentData, segments)
    if (!validation.isValid) {
      throw new Error(Object.values(validation.errors)[0])
    }

    // Generate ID if not provided
    const segmentId = segmentData.id || generateSegmentId(segmentData.name)

    // Check if ID already exists
    if (segments.find(s => s.id === segmentId)) {
      throw new Error('Segment ID already exists')
    }

    const newSegment = {
      id: segmentId,
      name: segmentData.name.trim(),
      description: segmentData.description.trim(),
      color: segmentData.color || '#9E9E9E',
      icon: segmentData.icon || '📋',
      isActive: segmentData.isActive !== undefined ? segmentData.isActive : true,
      departments: segmentData.departments || [],
      roles: segmentData.roles || [],
      sortOrder: segmentData.sortOrder || segments.length + 1,
      createdAt: new Date().toISOString(),
      createdBy: currentUser?.id || 'unknown',
      lastModifiedAt: new Date().toISOString(),
      lastModifiedBy: currentUser?.id || 'unknown'
    }

    setSegments(prev => [...prev, newSegment])
    return newSegment
  }

  /**
   * Update an existing segment
   */
  const updateSegment = (segmentId, updates, currentUser) => {
    const existingSegment = segments.find(s => s.id === segmentId)
    if (!existingSegment) {
      throw new Error('Segment not found')
    }

    // Create updated segment for validation
    const updatedSegment = { ...existingSegment, ...updates }

    // Validate
    const validation = validateSegment(updatedSegment, segments)
    if (!validation.isValid) {
      throw new Error(Object.values(validation.errors)[0])
    }

    const updated = {
      ...existingSegment,
      ...updates,
      lastModifiedAt: new Date().toISOString(),
      lastModifiedBy: currentUser?.id || 'unknown'
    }

    setSegments(prev => prev.map(s => s.id === segmentId ? updated : s))
    return updated
  }

  /**
   * Delete a segment (soft delete - mark as inactive)
   * Returns count of expenses that were using this segment
   */
  const deleteSegment = (segmentId, reassignToSegmentId = 'other') => {
    const segment = segments.find(s => s.id === segmentId)
    if (!segment) {
      throw new Error('Segment not found')
    }

    // Check if segment is used in expenses
    const expenses = JSON.parse(localStorage.getItem('expenses') || '[]')
    const affectedExpenses = expenses.filter(expense => {
      return expense.costSegments?.some(cs => cs.categoryId === segmentId)
    })

    // Reassign expenses to new segment
    if (affectedExpenses.length > 0 && reassignToSegmentId) {
      const reassignSegment = segments.find(s => s.id === reassignToSegmentId)
      if (!reassignSegment) {
        throw new Error('Reassignment segment not found')
      }

      const updatedExpenses = expenses.map(expense => {
        if (expense.costSegments) {
          return {
            ...expense,
            costSegments: expense.costSegments.map(cs => {
              if (cs.categoryId === segmentId) {
                return {
                  ...cs,
                  categoryId: reassignToSegmentId,
                  categoryName: reassignSegment.name,
                  reassignedFrom: segmentId,
                  reassignedAt: new Date().toISOString()
                }
              }
              return cs
            })
          }
        }
        return expense
      })

      localStorage.setItem('expenses', JSON.stringify(updatedExpenses))
    }

    // Soft delete - mark as inactive instead of removing
    setSegments(prev => prev.map(s =>
      s.id === segmentId ? { ...s, isActive: false, deletedAt: new Date().toISOString() } : s
    ))

    return {
      success: true,
      affectedExpensesCount: affectedExpenses.length,
      reassignedTo: reassignToSegmentId
    }
  }

  /**
   * Permanently delete a segment (hard delete)
   * Should only be used if segment has no associated expenses
   */
  const permanentlyDeleteSegment = (segmentId) => {
    const expenses = JSON.parse(localStorage.getItem('expenses') || '[]')
    const hasExpenses = expenses.some(expense => {
      return expense.costSegments?.some(cs => cs.categoryId === segmentId)
    })

    if (hasExpenses) {
      throw new Error('Cannot permanently delete segment with associated expenses')
    }

    setSegments(prev => prev.filter(s => s.id !== segmentId))
    return { success: true }
  }

  /**
   * Reorder segments
   */
  const reorderSegments = (reorderedSegments) => {
    const updatedSegments = reorderedSegments.map((segment, index) => ({
      ...segment,
      sortOrder: index + 1
    }))
    setSegments(updatedSegments)
    return updatedSegments
  }

  /**
   * Toggle segment active status
   */
  const toggleSegmentStatus = (segmentId) => {
    const segment = segments.find(s => s.id === segmentId)
    if (!segment) {
      throw new Error('Segment not found')
    }

    setSegments(prev => prev.map(s =>
      s.id === segmentId ? { ...s, isActive: !s.isActive } : s
    ))

    return !segment.isActive
  }

  /**
   * Get count of expenses using a segment
   */
  const getSegmentUsageCount = (segmentId) => {
    const expenses = JSON.parse(localStorage.getItem('expenses') || '[]')
    return expenses.filter(expense => {
      return expense.costSegments?.some(cs => cs.categoryId === segmentId)
    }).length
  }

  /**
   * Get segments with usage statistics
   */
  const getSegmentsWithUsage = () => {
    return segments.map(segment => ({
      ...segment,
      usageCount: getSegmentUsageCount(segment.id)
    }))
  }

  const value = {
    segments,
    loading,
    getAllSegments,
    getActiveSegments,
    getSegmentById,
    getSegmentsByDepartment,
    getSegmentsByRole,
    getSegmentsByAccess,
    createSegment,
    updateSegment,
    deleteSegment,
    permanentlyDeleteSegment,
    reorderSegments,
    toggleSegmentStatus,
    getSegmentUsageCount,
    getSegmentsWithUsage
  }

  return (
    <SegmentContext.Provider value={value}>
      {children}
    </SegmentContext.Provider>
  )
}
