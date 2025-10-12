import React from 'react'
import { render, screen, renderHook, act } from '@testing-library/react'
import { CurrencyProvider } from '../CurrencyContext'
import { useCurrency } from '../../hooks/useCurrency'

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

describe('CurrencyContext', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('CurrencyProvider', () => {
    it('should provide default exchange rates', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      expect(result.current.exchangeRates).toBeDefined()
      expect(result.current.exchangeRates.USD).toBe(1.0)
      expect(result.current.exchangeRates.EUR).toBeDefined()
      expect(result.current.exchangeRates.GBP).toBeDefined()
    })

    it('should provide base currency as USD', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      expect(result.current.baseCurrency).toBe('USD')
    })

    it('should load exchange rates from localStorage if available', () => {
      const customRates = {
        USD: 1.0,
        EUR: 1.25,
        GBP: 1.45
      }
      localStorage.setItem('exchangeRates', JSON.stringify(customRates))

      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      expect(result.current.exchangeRates.EUR).toBe(1.25)
      expect(result.current.exchangeRates.GBP).toBe(1.45)
    })
  })

  describe('getExchangeRate', () => {
    it('should return the correct exchange rate for a currency', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      const usdRate = result.current.getExchangeRate('USD')
      expect(usdRate).toBe(1.0)

      const eurRate = result.current.getExchangeRate('EUR')
      expect(eurRate).toBeGreaterThan(0)
    })

    it('should return 1.0 for invalid currency code', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      const rate = result.current.getExchangeRate('XYZ')
      expect(rate).toBe(1.0)
    })
  })

  describe('convertCurrency', () => {
    it('should convert from USD to EUR correctly', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      const converted = result.current.convertCurrency(100, 'USD', 'EUR')
      const eurRate = result.current.exchangeRates.EUR
      expect(converted).toBeCloseTo(100 / eurRate, 2)
    })

    it('should convert from EUR to USD correctly', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      const converted = result.current.convertCurrency(100, 'EUR', 'USD')
      const eurRate = result.current.exchangeRates.EUR
      expect(converted).toBeCloseTo(100 * eurRate, 2)
    })

    it('should return same amount when converting to same currency', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      const converted = result.current.convertCurrency(100, 'USD', 'USD')
      expect(converted).toBe(100)
    })

    it('should default to base currency when toCurrency not specified', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      const converted = result.current.convertCurrency(100, 'EUR')
      const eurRate = result.current.exchangeRates.EUR
      expect(converted).toBeCloseTo(100 * eurRate, 2)
    })

    it('should handle zero amounts', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      const converted = result.current.convertCurrency(0, 'EUR', 'USD')
      expect(converted).toBe(0)
    })

    it('should handle negative amounts', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      const converted = result.current.convertCurrency(-100, 'EUR', 'USD')
      const eurRate = result.current.exchangeRates.EUR
      expect(converted).toBeCloseTo(-100 * eurRate, 2)
    })

    it('should convert between two non-base currencies correctly', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      // Convert 100 EUR to GBP (via USD)
      const converted = result.current.convertCurrency(100, 'EUR', 'GBP')

      // Manual calculation: EUR -> USD -> GBP
      const eurRate = result.current.exchangeRates.EUR
      const gbpRate = result.current.exchangeRates.GBP
      const expected = (100 * eurRate) / gbpRate

      expect(converted).toBeCloseTo(expected, 2)
    })
  })

  describe('updateExchangeRate', () => {
    it('should update exchange rate for a currency', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      act(() => {
        result.current.updateExchangeRate('EUR', 1.30)
      })

      expect(result.current.exchangeRates.EUR).toBe(1.30)
    })

    it('should throw error when updating base currency rate', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      expect(() => {
        act(() => {
          result.current.updateExchangeRate('USD', 1.5)
        })
      }).toThrow()
    })

    it('should throw error for invalid rate (zero)', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      expect(() => {
        act(() => {
          result.current.updateExchangeRate('EUR', 0)
        })
      }).toThrow()
    })

    it('should throw error for invalid rate (negative)', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      expect(() => {
        act(() => {
          result.current.updateExchangeRate('EUR', -1.5)
        })
      }).toThrow()
    })

    it('should persist updated rate to localStorage', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      act(() => {
        result.current.updateExchangeRate('EUR', 1.35)
      })

      const storedRates = JSON.parse(localStorage.getItem('exchangeRates'))
      expect(storedRates.EUR).toBe(1.35)
    })

    it('should update lastUpdated timestamp', () => {
      const { result } = renderHook(() => useCurrency(), {
        wrapper: CurrencyProvider
      })

      const before = Date.now()

      act(() => {
        result.current.updateExchangeRate('EUR', 1.40)
      })

      const after = Date.now()
      const lastUpdated = result.current.lastUpdated.EUR

      expect(lastUpdated).toBeGreaterThanOrEqual(before)
      expect(lastUpdated).toBeLessThanOrEqual(after)
    })
  })

  describe('useCurrency hook', () => {
    it('should throw error when used outside CurrencyProvider', () => {
      // Suppress console.error for this test
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})

      expect(() => {
        renderHook(() => useCurrency())
      }).toThrow('useCurrency must be used within CurrencyProvider')

      consoleSpy.mockRestore()
    })
  })
})
