import { SUPPORTED_CURRENCIES, getCurrencySymbol as getCurrencySymbolUtil } from './currencies'

// Re-export getCurrencySymbol for convenience
export { getCurrencySymbol } from './currencies'

/**
 * Format amount with currency symbol and proper locale formatting
 * @param {number} amount - The amount to format
 * @param {string} currencyCode - ISO 4217 currency code (e.g., 'USD', 'EUR')
 * @returns {string} Formatted currency string (e.g., '$100.00', '€85.50')
 */
export const formatCurrency = (amount, currencyCode = 'USD') => {
  const currency = SUPPORTED_CURRENCIES.find(c => c.code === currencyCode)
  const locale = currency ? currency.locale : 'en-US'

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount)
  } catch (error) {
    // Fallback if currency code is invalid
    return `${getCurrencySymbolUtil(currencyCode)}${amount.toFixed(2)}`
  }
}

/**
 * Format amount with currency symbol only (no decimals if whole number)
 * @param {number} amount - The amount to format
 * @param {string} currencyCode - ISO 4217 currency code
 * @returns {string} Formatted currency string
 */
export const formatCurrencyCompact = (amount, currencyCode = 'USD') => {
  const isWholeNumber = amount % 1 === 0
  const currency = SUPPORTED_CURRENCIES.find(c => c.code === currencyCode)
  const locale = currency ? currency.locale : 'en-US'

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: isWholeNumber ? 0 : 2,
      maximumFractionDigits: 2
    }).format(amount)
  } catch (error) {
    return `${getCurrencySymbolUtil(currencyCode)}${amount.toFixed(isWholeNumber ? 0 : 2)}`
  }
}

/**
 * Parse currency string to number
 * @param {string} currencyString - String like '$100.00' or '100'
 * @returns {number} Parsed number
 */
export const parseCurrencyString = (currencyString) => {
  if (typeof currencyString === 'number') return currencyString

  // Remove currency symbols and spaces
  const cleaned = currencyString.replace(/[^0-9.-]/g, '')
  return parseFloat(cleaned) || 0
}

/**
 * Format exchange rate
 * @param {number} rate - Exchange rate value
 * @param {number} decimals - Number of decimal places (default: 4)
 * @returns {string} Formatted rate
 */
export const formatExchangeRate = (rate, decimals = 4) => {
  return rate.toFixed(decimals)
}
