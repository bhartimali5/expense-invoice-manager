import React, { createContext, useState, useEffect } from 'react'
import { DEFAULT_EXCHANGE_RATES, BASE_CURRENCY, isCurrencySupported } from '../utils/currencies'

export const CurrencyContext = createContext(null)

const EXCHANGE_RATES_KEY = 'exchange_rates'
const RATES_LAST_UPDATED_KEY = 'exchange_rates_updated'

export const CurrencyProvider = ({ children }) => {
  const [exchangeRates, setExchangeRates] = useState(DEFAULT_EXCHANGE_RATES)
  const [lastUpdated, setLastUpdated] = useState({})
  const [baseCurrency] = useState(BASE_CURRENCY)

  // Load exchange rates from localStorage on mount
  useEffect(() => {
    const storedRates = localStorage.getItem(EXCHANGE_RATES_KEY)
    const storedUpdates = localStorage.getItem(RATES_LAST_UPDATED_KEY)

    if (storedRates) {
      try {
        setExchangeRates(JSON.parse(storedRates))
      } catch (error) {
        console.error('Failed to load exchange rates:', error)
      }
    }

    if (storedUpdates) {
      try {
        setLastUpdated(JSON.parse(storedUpdates))
      } catch (error) {
        console.error('Failed to load rate updates:', error)
      }
    }
  }, [])

  // Save exchange rates to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(EXCHANGE_RATES_KEY, JSON.stringify(exchangeRates))
  }, [exchangeRates])

  // Save last updated timestamps
  useEffect(() => {
    if (Object.keys(lastUpdated).length > 0) {
      localStorage.setItem(RATES_LAST_UPDATED_KEY, JSON.stringify(lastUpdated))
    }
  }, [lastUpdated])

  /**
   * Get exchange rate for a currency (to USD)
   * @param {string} currencyCode - Currency code (e.g., 'EUR')
   * @returns {number} Exchange rate
   */
  const getExchangeRate = (currencyCode) => {
    if (currencyCode === baseCurrency) return 1.0
    return exchangeRates[currencyCode] || 1.0
  }

  /**
   * Convert amount from one currency to another
   * @param {number} amount - Amount to convert
   * @param {string} fromCurrency - Source currency code
   * @param {string} toCurrency - Target currency code
   * @returns {number} Converted amount
   */
  const convertCurrency = (amount, fromCurrency, toCurrency = baseCurrency) => {
    if (!amount || amount === 0) return 0
    if (fromCurrency === toCurrency) return amount

    // Convert to base currency first
    const toBaseRate = getExchangeRate(fromCurrency)
    const amountInBase = amount * toBaseRate

    // Convert from base to target currency
    if (toCurrency === baseCurrency) {
      return amountInBase
    }

    const fromBaseRate = getExchangeRate(toCurrency)
    return amountInBase / fromBaseRate
  }

  /**
   * Update exchange rate for a currency
   * @param {string} currencyCode - Currency code to update
   * @param {number} newRate - New exchange rate
   * @returns {boolean} Success status
   */
  const updateExchangeRate = (currencyCode, newRate) => {
    if (!isCurrencySupported(currencyCode)) {
      console.error(`Unsupported currency: ${currencyCode}`)
      return false
    }

    if (currencyCode === baseCurrency) {
      console.error('Cannot update base currency rate')
      return false
    }

    if (newRate <= 0) {
      console.error('Exchange rate must be positive')
      return false
    }

    setExchangeRates(prev => ({
      ...prev,
      [currencyCode]: newRate
    }))

    setLastUpdated(prev => ({
      ...prev,
      [currencyCode]: new Date().toISOString()
    }))

    return true
  }

  /**
   * Update multiple exchange rates at once
   * @param {Object} rates - Object with currency codes as keys and rates as values
   * @returns {boolean} Success status
   */
  const updateMultipleRates = (rates) => {
    const updatedRates = { ...exchangeRates }
    const updatedTimestamps = { ...lastUpdated }
    const timestamp = new Date().toISOString()

    let hasErrors = false

    Object.entries(rates).forEach(([currencyCode, rate]) => {
      if (currencyCode === baseCurrency) {
        console.error('Cannot update base currency rate')
        hasErrors = true
        return
      }

      if (!isCurrencySupported(currencyCode)) {
        console.error(`Unsupported currency: ${currencyCode}`)
        hasErrors = true
        return
      }

      if (rate <= 0) {
        console.error(`Invalid rate for ${currencyCode}: ${rate}`)
        hasErrors = true
        return
      }

      updatedRates[currencyCode] = rate
      updatedTimestamps[currencyCode] = timestamp
    })

    if (!hasErrors) {
      setExchangeRates(updatedRates)
      setLastUpdated(updatedTimestamps)
      return true
    }

    return false
  }

  /**
   * Reset exchange rates to defaults
   */
  const resetExchangeRates = () => {
    setExchangeRates(DEFAULT_EXCHANGE_RATES)
    setLastUpdated({})
  }

  /**
   * Get last updated timestamp for a currency
   * @param {string} currencyCode - Currency code
   * @returns {string|null} ISO timestamp or null
   */
  const getLastUpdated = (currencyCode) => {
    return lastUpdated[currencyCode] || null
  }

  const value = {
    baseCurrency,
    exchangeRates,
    lastUpdated,
    getExchangeRate,
    convertCurrency,
    updateExchangeRate,
    updateMultipleRates,
    resetExchangeRates,
    getLastUpdated
  }

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  )
}
