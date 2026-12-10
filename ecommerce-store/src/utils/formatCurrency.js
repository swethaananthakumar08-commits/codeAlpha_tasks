/**
 * Indian Rupee (INR) currency formatter
 * Formats numbers into the standard Indian numbering system (e.g. ₹1,29,999 or ₹1,499)
 */
export function formatINR(amount, options = {}) {
  const num = Number(amount);
  if (isNaN(num)) return '₹0';

  const { showDecimals = false } = options;

  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0
  }).format(num);

  return formatted;
}

/**
 * Clean numeric string without currency symbol, formatted in Indian system
 */
export function formatNumberIN(num) {
  const n = Number(num);
  if (isNaN(n)) return '0';
  return new Intl.NumberFormat('en-IN').format(n);
}

export default formatINR;
