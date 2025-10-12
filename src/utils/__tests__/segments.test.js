import {
  DEFAULT_SEGMENTS,
  SEGMENT_COLORS,
  SEGMENT_ICONS,
  validateSegment,
  generateSegmentId,
  filterSegmentsByAccess
} from '../segments'

describe('segments utilities', () => {
  describe('DEFAULT_SEGMENTS', () => {
    test('contains expected default segments', () => {
      expect(DEFAULT_SEGMENTS).toBeInstanceOf(Array)
      expect(DEFAULT_SEGMENTS.length).toBeGreaterThan(0)

      // Check for essential default segments
      const segmentIds = DEFAULT_SEGMENTS.map(s => s.id)
      expect(segmentIds).toContain('travel')
      expect(segmentIds).toContain('meals')
      expect(segmentIds).toContain('other')
    })

    test('all default segments have required properties', () => {
      DEFAULT_SEGMENTS.forEach(segment => {
        expect(segment).toHaveProperty('id')
        expect(segment).toHaveProperty('name')
        expect(segment).toHaveProperty('description')
        expect(segment).toHaveProperty('color')
        expect(segment).toHaveProperty('icon')
        expect(segment).toHaveProperty('isActive')
        expect(segment).toHaveProperty('departments')
        expect(segment).toHaveProperty('roles')
        expect(segment).toHaveProperty('sortOrder')
      })
    })

    test('all default segments are active', () => {
      DEFAULT_SEGMENTS.forEach(segment => {
        expect(segment.isActive).toBe(true)
      })
    })

    test('most default segments have empty or specific access restrictions', () => {
      // Check that all segments have departments and roles arrays
      DEFAULT_SEGMENTS.forEach(segment => {
        expect(Array.isArray(segment.departments)).toBe(true)
        expect(Array.isArray(segment.roles)).toBe(true)
      })

      // Check specific segments with restrictions
      const marketing = DEFAULT_SEGMENTS.find(s => s.id === 'marketing')
      expect(marketing.departments).toContain('Marketing')

      const research = DEFAULT_SEGMENTS.find(s => s.id === 'research')
      expect(research.departments).toContain('Engineering')
    })
  })

  describe('SEGMENT_COLORS', () => {
    test('contains array of color hex codes', () => {
      expect(SEGMENT_COLORS).toBeInstanceOf(Array)
      expect(SEGMENT_COLORS.length).toBeGreaterThan(0)

      SEGMENT_COLORS.forEach(color => {
        expect(color).toMatch(/^#[0-9A-F]{6}$/i)
      })
    })
  })

  describe('SEGMENT_ICONS', () => {
    test('contains array of emoji icons', () => {
      expect(SEGMENT_ICONS).toBeInstanceOf(Array)
      expect(SEGMENT_ICONS.length).toBeGreaterThan(0)
    })
  })

  describe('validateSegment', () => {
    test('validates segment with valid data', () => {
      const segment = {
        name: 'Test Segment',
        description: 'This is a valid test segment description'
      }

      const result = validateSegment(segment, [])
      expect(result.isValid).toBe(true)
      expect(result.errors).toEqual({})
    })

    test('rejects segment with name too short', () => {
      const segment = {
        name: 'A',
        description: 'Valid description'
      }

      const result = validateSegment(segment, [])
      expect(result.isValid).toBe(false)
      expect(result.errors.name).toBeDefined()
    })

    test('rejects segment with missing name', () => {
      const segment = {
        description: 'Valid description'
      }

      const result = validateSegment(segment, [])
      expect(result.isValid).toBe(false)
      expect(result.errors.name).toBeDefined()
    })

    test('rejects segment with description too short', () => {
      const segment = {
        name: 'Valid Name',
        description: 'Short'
      }

      const result = validateSegment(segment, [])
      expect(result.isValid).toBe(false)
      expect(result.errors.description).toBeDefined()
    })

    test('rejects segment with duplicate name (case insensitive)', () => {
      const existingSegments = [
        { id: 'existing', name: 'Travel', description: 'Existing segment' }
      ]

      const newSegment = {
        name: 'travel',
        description: 'Valid description'
      }

      const result = validateSegment(newSegment, existingSegments)
      expect(result.isValid).toBe(false)
      expect(result.errors.name).toContain('already exists')
    })

    test('allows updating segment with same name', () => {
      const existingSegments = [
        { id: 'seg-1', name: 'Travel', description: 'Existing segment' }
      ]

      const updatedSegment = {
        id: 'seg-1',
        name: 'Travel',
        description: 'Updated description for travel'
      }

      const result = validateSegment(updatedSegment, existingSegments)
      expect(result.isValid).toBe(true)
    })

    test('rejects segment with whitespace-only name', () => {
      const segment = {
        name: '   ',
        description: 'Valid description'
      }

      const result = validateSegment(segment, [])
      expect(result.isValid).toBe(false)
      expect(result.errors.name).toBeDefined()
    })
  })

  describe('generateSegmentId', () => {
    test('generates lowercase slug from name with timestamp', () => {
      const id = generateSegmentId('Test Segment')
      expect(id).toMatch(/^test-segment-[a-z0-9]+$/)
    })

    test('replaces spaces with hyphens', () => {
      const id = generateSegmentId('Multiple Word Segment')
      expect(id).toMatch(/^multiple-word-segment-[a-z0-9]+$/)
    })

    test('removes special characters', () => {
      const id = generateSegmentId('Test@Segment#123')
      expect(id).toMatch(/^[a-z0-9-]+$/)
    })

    test('handles names with multiple spaces', () => {
      const id = generateSegmentId('Test    Multiple    Spaces')
      expect(id).not.toContain('  ')
    })
  })

  describe('filterSegmentsByAccess', () => {
    const segments = [
      {
        id: 'all-access',
        name: 'All Access',
        isActive: true,
        departments: [],
        roles: []
      },
      {
        id: 'eng-only',
        name: 'Engineering Only',
        isActive: true,
        departments: ['Engineering'],
        roles: []
      },
      {
        id: 'manager-only',
        name: 'Manager Only',
        isActive: true,
        departments: [],
        roles: ['Manager']
      },
      {
        id: 'eng-manager',
        name: 'Engineering Manager',
        isActive: true,
        departments: ['Engineering'],
        roles: ['Manager']
      },
      {
        id: 'inactive',
        name: 'Inactive Segment',
        isActive: false,
        departments: [],
        roles: []
      }
    ]

    test('returns segments available to all when no restrictions', () => {
      const filtered = filterSegmentsByAccess(segments, 'HR', 'Employee')
      expect(filtered.length).toBeGreaterThan(0)
      expect(filtered.find(s => s.id === 'all-access')).toBeDefined()
    })

    test('filters by department', () => {
      const filtered = filterSegmentsByAccess(segments, 'Engineering', 'Employee')
      expect(filtered.find(s => s.id === 'eng-only')).toBeDefined()
      expect(filtered.find(s => s.id === 'all-access')).toBeDefined()
    })

    test('filters by role', () => {
      const filtered = filterSegmentsByAccess(segments, 'HR', 'Manager')
      expect(filtered.find(s => s.id === 'manager-only')).toBeDefined()
      expect(filtered.find(s => s.id === 'all-access')).toBeDefined()
    })

    test('filters by both department and role', () => {
      const filtered = filterSegmentsByAccess(segments, 'Engineering', 'Manager')
      expect(filtered.find(s => s.id === 'eng-manager')).toBeDefined()
      expect(filtered.find(s => s.id === 'eng-only')).toBeDefined()
      expect(filtered.find(s => s.id === 'manager-only')).toBeDefined()
      expect(filtered.find(s => s.id === 'all-access')).toBeDefined()
    })

    test('excludes inactive segments', () => {
      const filtered = filterSegmentsByAccess(segments, 'Engineering', 'Manager')
      expect(filtered.find(s => s.id === 'inactive')).toBeUndefined()
    })

    test('excludes segments restricted to other departments', () => {
      const filtered = filterSegmentsByAccess(segments, 'HR', 'Employee')
      expect(filtered.find(s => s.id === 'eng-only')).toBeUndefined()
      expect(filtered.find(s => s.id === 'eng-manager')).toBeUndefined()
    })

    test('excludes segments restricted to other roles', () => {
      const filtered = filterSegmentsByAccess(segments, 'Engineering', 'Employee')
      expect(filtered.find(s => s.id === 'manager-only')).toBeUndefined()
      expect(filtered.find(s => s.id === 'eng-manager')).toBeUndefined()
    })

    test('returns empty array when segments is empty', () => {
      const filtered = filterSegmentsByAccess([], 'Engineering', 'Manager')
      expect(filtered).toEqual([])
    })

    test('handles undefined department and role', () => {
      const filtered = filterSegmentsByAccess(segments, undefined, undefined)
      expect(filtered.find(s => s.id === 'all-access')).toBeDefined()
      expect(filtered.find(s => s.id === 'eng-only')).toBeUndefined()
    })
  })
})
