/** Format a monetary amount for marketplace and earnings surfaces. */
export function formatMoney(amount: number, currency = 'THB') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
