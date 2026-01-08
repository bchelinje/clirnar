export interface PostcodeResult {
  postcode: string
  latitude: number
  longitude: number
  town?: string // admin_district from API
  district?: string // parliamentary_constituency
  region?: string // region from API
  country?: string
  formatted_address: string
}

class PostcodeService {
  private baseUrl = 'https://api.postcodes.io'

  async autocomplete(query: string): Promise<string[]> {
    try {
      const cleanQuery = query.trim().replace(/\s+/g, '')
      if (cleanQuery.length < 2) return []

      const response = await fetch(`${this.baseUrl}/postcodes/${cleanQuery}/autocomplete`)
      const data = await response.json()

      if (data.status === 200 && data.result) {
        return data.result
      }
      return []
    } catch (error) {
      console.error('Postcode autocomplete error:', error)
      return []
    }
  }

  async getPostcodeDetails(postcode: string): Promise<PostcodeResult | null> {
    try {
      const cleanPostcode = postcode.trim().replace(/\s+/g, '')
      const response = await fetch(`${this.baseUrl}/postcodes/${cleanPostcode}`)
      const data = await response.json()

      if (data.status === 200 && data.result) {
        const result = data.result
        // Build formatted address from available fields
        const addressParts = [
          result.admin_district,
          result.region,
          result.postcode
        ].filter(Boolean)

        return {
          postcode: result.postcode,
          latitude: result.latitude,
          longitude: result.longitude,
          town: result.admin_district, // City/Town
          district: result.parliamentary_constituency, // District
          region: result.region, // Region (e.g., "London", "South East")
          country: result.country,
          formatted_address: addressParts.join(', ')
        }
      }
      return null
    } catch (error) {
      console.error('Postcode details error:', error)
      return null
    }
  }

  isValidUKPostcode(postcode: string): boolean {
    const regex = /^[A-Z]{1,2}\d{1,2}[A-Z]?\s?\d[A-Z]{2}$/i
    return regex.test(postcode.trim())
  }

  formatPostcode(postcode: string): string {
    const clean = postcode.trim().toUpperCase().replace(/\s+/g, '')
    if (clean.length >= 3) {
      return `${clean.substring(0, clean.length - 3)} ${clean.substring(clean.length - 3)}`
    }
    return postcode.toUpperCase()
  }
}

export const postcodeService = new PostcodeService()
