/**
 * Default segments (cost categories) for expense allocation
 * These are created on first app load and can be managed by admins
 */

export const DEFAULT_SEGMENTS = [
  {
    id: 'travel',
    name: 'Travel',
    description: 'Business travel expenses including flights, hotels, rental cars, and transportation',
    color: '#2196F3',
    icon: '✈️',
    isActive: true,
    departments: [], // Empty = available to all departments
    roles: [], // Empty = available to all roles
    sortOrder: 1,
    createdAt: new Date().toISOString(),
    createdBy: 'system'
  },
  {
    id: 'meals',
    name: 'Meals & Entertainment',
    description: 'Business meals, client entertainment, and team dining expenses',
    color: '#FF9800',
    icon: '🍽️',
    isActive: true,
    departments: [],
    roles: [],
    sortOrder: 2,
    createdAt: new Date().toISOString(),
    createdBy: 'system'
  },
  {
    id: 'supplies',
    name: 'Office Supplies',
    description: 'Office equipment, stationery, and general supplies',
    color: '#9C27B0',
    icon: '📎',
    isActive: true,
    departments: [],
    roles: [],
    sortOrder: 3,
    createdAt: new Date().toISOString(),
    createdBy: 'system'
  },
  {
    id: 'software',
    name: 'Software & Subscriptions',
    description: 'Software licenses, SaaS subscriptions, and digital tools',
    color: '#00BCD4',
    icon: '💻',
    isActive: true,
    departments: [],
    roles: [],
    sortOrder: 4,
    createdAt: new Date().toISOString(),
    createdBy: 'system'
  },
  {
    id: 'equipment',
    name: 'Equipment & Hardware',
    description: 'Computer hardware, electronics, and equipment purchases',
    color: '#4CAF50',
    icon: '🖥️',
    isActive: true,
    departments: [],
    roles: [],
    sortOrder: 5,
    createdAt: new Date().toISOString(),
    createdBy: 'system'
  },
  {
    id: 'training',
    name: 'Training & Development',
    description: 'Professional development, courses, conferences, and training programs',
    color: '#FF5722',
    icon: '📚',
    isActive: true,
    departments: [],
    roles: [],
    sortOrder: 6,
    createdAt: new Date().toISOString(),
    createdBy: 'system'
  },
  {
    id: 'marketing',
    name: 'Marketing',
    description: 'Ad campaigns, events, digital marketing spend, and promotional materials',
    color: '#E91E63',
    icon: '📱',
    isActive: true,
    departments: ['Marketing', 'Sales'],
    roles: [],
    sortOrder: 7,
    createdAt: new Date().toISOString(),
    createdBy: 'system'
  },
  {
    id: 'research',
    name: 'Research & Development',
    description: 'R&D expenses, prototyping, testing, and innovation projects',
    color: '#3F51B5',
    icon: '🔬',
    isActive: true,
    departments: ['Engineering', 'Product'],
    roles: [],
    sortOrder: 8,
    createdAt: new Date().toISOString(),
    createdBy: 'system'
  },
  {
    id: 'operations',
    name: 'Operations',
    description: 'Operational expenses, facilities, utilities, and maintenance',
    color: '#795548',
    icon: '⚙️',
    isActive: true,
    departments: [],
    roles: [],
    sortOrder: 9,
    createdAt: new Date().toISOString(),
    createdBy: 'system'
  },
  {
    id: 'other',
    name: 'Other',
    description: 'Miscellaneous business expenses that do not fit into other categories',
    color: '#9E9E9E',
    icon: '📋',
    isActive: true,
    departments: [],
    roles: [],
    sortOrder: 10,
    createdAt: new Date().toISOString(),
    createdBy: 'system'
  }
]

/**
 * Validate segment data
 */
export const validateSegment = (segment, existingSegments = []) => {
  const errors = {}

  // Name validation
  if (!segment.name || segment.name.trim().length < 2) {
    errors.name = 'Segment name must be at least 2 characters'
  }

  // Check for duplicate name (case-insensitive)
  const duplicateName = existingSegments.find(
    s => s.id !== segment.id &&
    s.name.toLowerCase() === segment.name.toLowerCase()
  )
  if (duplicateName) {
    errors.name = 'A segment with this name already exists'
  }

  // Description validation
  if (!segment.description || segment.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters'
  }

  // Color validation (hex color)
  if (segment.color && !/^#[0-9A-F]{6}$/i.test(segment.color)) {
    errors.color = 'Color must be a valid hex code (e.g., #FF5733)'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  }
}

/**
 * Filter segments based on user's department and role
 */
export const filterSegmentsByAccess = (segments, userDepartment, userRole) => {
  return segments.filter(segment => {
    if (!segment.isActive) return false

    // Check department access
    const hasDepartmentAccess =
      segment.departments.length === 0 || // Available to all departments
      segment.departments.includes(userDepartment)

    // Check role access
    const hasRoleAccess =
      segment.roles.length === 0 || // Available to all roles
      segment.roles.includes(userRole)

    return hasDepartmentAccess && hasRoleAccess
  })
}

/**
 * Sort segments by sortOrder
 */
export const sortSegments = (segments) => {
  return [...segments].sort((a, b) => a.sortOrder - b.sortOrder)
}

/**
 * Get segment by ID
 */
export const getSegmentById = (segments, segmentId) => {
  return segments.find(s => s.id === segmentId)
}

/**
 * Generate unique segment ID
 */
export const generateSegmentId = (name) => {
  const base = name.toLowerCase().replace(/[^a-z0-9]/g, '-')
  const timestamp = Date.now().toString(36)
  return `${base}-${timestamp}`
}

/**
 * Color palette for segments
 */
export const SEGMENT_COLORS = [
  '#2196F3', // Blue
  '#FF9800', // Orange
  '#9C27B0', // Purple
  '#00BCD4', // Cyan
  '#4CAF50', // Green
  '#FF5722', // Deep Orange
  '#E91E63', // Pink
  '#3F51B5', // Indigo
  '#795548', // Brown
  '#009688', // Teal
  '#FFC107', // Amber
  '#673AB7', // Deep Purple
  '#8BC34A', // Light Green
  '#FF6F00', // Orange Accent
  '#9E9E9E'  // Grey
]

/**
 * Icon options for segments
 */
export const SEGMENT_ICONS = [
  '✈️', '🍽️', '📎', '💻', '🖥️', '📚', '📱', '🔬',
  '⚙️', '📋', '🏢', '🚗', '🎯', '💼', '📊', '🎨',
  '🔧', '📦', '🎓', '🏥', '🔒', '📞', '✉️', '🌐'
]
