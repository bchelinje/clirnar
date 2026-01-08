/**
 * Calculate distance between two geographic coordinates using the Haversine formula
 * @param lat1 - Latitude of first point
 * @param lon1 - Longitude of first point
 * @param lat2 - Latitude of second point
 * @param lon2 - Longitude of second point
 * @returns Distance in miles
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3958.8 // Radius of Earth in miles
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const distance = R * c

  return distance
}

/**
 * Convert degrees to radians
 * @param degrees - Angle in degrees
 * @returns Angle in radians
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180)
}

/**
 * Check if a job is within a cleaner's service radius
 * @param jobLat - Job latitude
 * @param jobLon - Job longitude
 * @param cleanerLat - Cleaner's current latitude
 * @param cleanerLon - Cleaner's current longitude
 * @param serviceRadiusMiles - Cleaner's service radius in miles
 * @returns true if job is within radius
 */
export function isJobWithinRadius(
  jobLat: number,
  jobLon: number,
  cleanerLat: number,
  cleanerLon: number,
  serviceRadiusMiles: number
): boolean {
  const distance = calculateDistance(jobLat, jobLon, cleanerLat, cleanerLon)
  return distance <= serviceRadiusMiles
}

/**
 * Format distance for display
 * @param miles - Distance in miles
 * @returns Formatted string
 */
export function formatDistance(miles: number): string {
  if (miles < 0.1) {
    return 'Less than 0.1 miles'
  }
  return `${miles.toFixed(1)} miles away`
}
