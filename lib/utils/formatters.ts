/**
 * Format job type from camelCase to Title Case
 * @param jobType - The job type in camelCase (e.g., 'deepClean')
 * @returns Formatted job type in Title Case (e.g., 'Deep Clean')
 */
export function formatJobType(jobType: string): string {
  // Convert camelCase to separate words
  const words = jobType.replace(/([A-Z])/g, ' $1').trim()

  // Capitalize first letter of each word
  return words
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}
