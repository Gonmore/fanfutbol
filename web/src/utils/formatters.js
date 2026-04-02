/**
 * Format a price value for display
 * @param {number} price - Price in millions (e.g., 8.5 for 8.5M)
 * @returns {string} Formatted price string
 */
export const formatPrice = (price) => {
  if (price === null || price === undefined) return '0M';

  const numPrice = typeof price === 'string' ? parseFloat(price) : price;

  if (isNaN(numPrice)) return '0M';

  // Format as millions with 1 decimal place
  return `${numPrice.toFixed(1)}M`;
};