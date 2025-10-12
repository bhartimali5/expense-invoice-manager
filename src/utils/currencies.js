// Supported currencies with ISO 4217 codes
export const SUPPORTED_CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$', locale: 'en-US' },
  { code: 'EUR', name: 'Euro', symbol: '€', locale: 'de-DE' },
  { code: 'GBP', name: 'British Pound', symbol: '£', locale: 'en-GB' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', locale: 'ja-JP' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', locale: 'en-CA' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', locale: 'en-AU' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', locale: 'de-CH' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', locale: 'zh-CN' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', locale: 'en-IN' }
]

// Default exchange rates (1 unit of currency = X USD)
// These can be updated by Finance/Admin users
export const DEFAULT_EXCHANGE_RATES = {
  'USD': 1.0,        // Base currency
  'EUR': 1.18,       // 1 EUR = 1.18 USD
  'GBP': 1.38,       // 1 GBP = 1.38 USD
  'JPY': 0.0091,     // 1 JPY = 0.0091 USD
  'CAD': 0.79,       // 1 CAD = 0.79 USD
  'AUD': 0.75,       // 1 AUD = 0.75 USD
  'CHF': 1.13,       // 1 CHF = 1.13 USD
  'CNY': 0.15,       // 1 CNY = 0.15 USD
  'INR': 0.012       // 1 INR = 0.012 USD
}

// Base currency for the organization
export const BASE_CURRENCY = 'USD'

// Get currency by code
export const getCurrencyByCode = (code) => {
  return SUPPORTED_CURRENCIES.find(c => c.code === code)
}

// Get currency symbol
export const getCurrencySymbol = (code) => {
  const currency = getCurrencyByCode(code)
  return currency ? currency.symbol : '$'
}

// Get currency name
export const getCurrencyName = (code) => {
  const currency = getCurrencyByCode(code)
  return currency ? currency.name : 'Unknown'
}

// Check if currency is supported
export const isCurrencySupported = (code) => {
  return SUPPORTED_CURRENCIES.some(c => c.code === code)
}

// Get all currency codes
export const getAllCurrencyCodes = () => {
  return SUPPORTED_CURRENCIES.map(c => c.code)
}
