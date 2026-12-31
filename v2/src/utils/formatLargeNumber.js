// Formats money in full up to a crore, so every screen shows the same figure the same way
// 3,79,370 -> ₹3,79,370
// 1,23,45,678 -> ₹1.23Cr

export function formatLargeNumber(amount, country) {
  const absAmount = Math.abs(amount)
  const isNegative = amount < 0
  
  // Get currency symbol based on country
  const getCurrencySymbol = () => {
    switch (country) {
      case 'India': return '₹'
      case 'United States': return '$'
      case 'United Kingdom': return '£'
      case 'European Union': return '€'
      case 'Japan': return '¥'
      case 'Australia': return 'A$'
      case 'Canada': return 'C$'
      default: return '₹'
    }
  }

  const symbol = getCurrencySymbol()
  const sign = isNegative ? '-' : ''

  // Full figures up to a crore, so every screen shows money the same way
  if (absAmount < 10000000) {
    return `${sign}${symbol}${absAmount.toLocaleString('en-IN')}`
  }
  
  // If amount is in crores
  const crores = absAmount / 10000000
  return `${sign}${symbol}${crores.toFixed(2)}Cr`
}
