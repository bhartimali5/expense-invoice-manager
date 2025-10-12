import { formatCurrency, getCurrencySymbol } from '../currencyFormatter'

describe('currencyFormatter', () => {
  describe('formatCurrency', () => {
    it('should format USD correctly', () => {
      expect(formatCurrency(1234.56, 'USD')).toBe('$1,234.56')
    })

    it('should format EUR correctly', () => {
      expect(formatCurrency(1234.56, 'EUR')).toContain('1')
      expect(formatCurrency(1234.56, 'EUR')).toContain('234')
      expect(formatCurrency(1234.56, 'EUR')).toContain('56')
    })

    it('should format GBP correctly', () => {
      expect(formatCurrency(1234.56, 'GBP')).toContain('£')
      expect(formatCurrency(1234.56, 'GBP')).toContain('1,234.56')
    })

    it('should format JPY correctly (no decimal places)', () => {
      const result = formatCurrency(1234, 'JPY')
      // JPY rendering may vary by environment (¥ or ￥)
      expect(result).toMatch(/[¥￥]/)
      expect(result).toContain('1,234')
    })

    it('should format INR correctly', () => {
      const result = formatCurrency(1234.56, 'INR')
      expect(result).toContain('₹')
      expect(result).toContain('1,234.56')
    })

    it('should default to USD if no currency provided', () => {
      expect(formatCurrency(1234.56)).toBe('$1,234.56')
    })

    it('should handle zero amounts', () => {
      expect(formatCurrency(0, 'USD')).toBe('$0.00')
    })

    it('should handle negative amounts', () => {
      expect(formatCurrency(-1234.56, 'USD')).toBe('-$1,234.56')
    })

    it('should handle very large amounts', () => {
      expect(formatCurrency(1234567890.12, 'USD')).toBe('$1,234,567,890.12')
    })

    it('should handle amounts with many decimal places', () => {
      const result = formatCurrency(123.456789, 'USD')
      expect(result).toBe('$123.46') // Should round to 2 decimal places
    })
  })

  describe('getCurrencySymbol', () => {
    it('should return correct symbol for USD', () => {
      expect(getCurrencySymbol('USD')).toBe('$')
    })

    it('should return correct symbol for EUR', () => {
      expect(getCurrencySymbol('EUR')).toBe('€')
    })

    it('should return correct symbol for GBP', () => {
      expect(getCurrencySymbol('GBP')).toBe('£')
    })

    it('should return correct symbol for JPY', () => {
      expect(getCurrencySymbol('JPY')).toBe('¥')
    })

    it('should return correct symbol for INR', () => {
      expect(getCurrencySymbol('INR')).toBe('₹')
    })

    it('should return default symbol if currency not found', () => {
      expect(getCurrencySymbol('XYZ')).toBe('$') // Returns default $
    })

    it('should default to $ if no currency provided', () => {
      expect(getCurrencySymbol()).toBe('$')
    })
  })
})
