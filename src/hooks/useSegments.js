import { useContext } from 'react'
import { SegmentContext } from '../context/SegmentContext'

/**
 * Hook to access segment context
 * @throws {Error} If used outside SegmentProvider
 */
export function useSegments() {
  const context = useContext(SegmentContext)

  if (!context) {
    throw new Error('useSegments must be used within SegmentProvider')
  }

  return context
}
