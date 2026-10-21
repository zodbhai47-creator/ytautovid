export interface PlaceMatch {
  country: string
  label: string
  center: [number, number]
  pin?: [number, number]
  pinLabel?: string
  index: number
}

interface CountryEntry {
  name: string
  aliases: string[]
  center: [number, number]
}

interface CityEntry {
  name: string
  country: string
  aliases: string[]
  center: [number, number]
}

const COUNTRIES: CountryEntry[] = [
  { name: 'United States of America', aliases: ['united states', 'usa', 'u.s.', 'america'], center: [-98, 39] },
  { name: 'United Kingdom', aliases: ['united kingdom', 'uk', 'u.k.', 'britain', 'great britain', 'england', 'scotland', 'wales'], center: [-3, 54] },
  { name: 'Canada', aliases: ['canada'], center: [-106, 56] },
  { name: 'Mexico', aliases: ['mexico'], center: [-102, 23] },
  { name: 'Brazil', aliases: ['brazil', 'brasil'], center: [-52, -12] },
  { name: 'Argentina', aliases: ['argentina'], center: [-64, -34] },
  { name: 'Chile', aliases: ['chile'], center: [-71, -35] },
  { name: 'Colombia', aliases: ['colombia'], center: [-73, 4] },
  { name: 'Peru', aliases: ['peru'], center: [-75, -10] },
  { name: 'Cuba', aliases: ['cuba'], center: [-79, 22] },
  { name: 'France', aliases: ['france'], center: [2, 47] },
  { name: 'Germany', aliases: ['germany', 'deutschland'], center: [10, 51] },
  { name: 'Italy', aliases: ['italy', 'italia'], center: [12, 43] },
  { name: 'Spain', aliases: ['spain', 'españa'], center: [-4, 40] },
  { name: 'Portugal', aliases: ['portugal'], center: [-8, 39] },
  { name: 'Netherlands', aliases: ['netherlands', 'holland'], center: [5, 52] },
  { name: 'Belgium', aliases: ['belgium'], center: [4, 51] },
  { name: 'Ireland', aliases: ['ireland'], center: [-8, 53] },
  { name: 'Iceland', aliases: ['iceland'], center: [-19, 65] },
  { name: 'Norway', aliases: ['norway'], center: [8, 64] },
  { name: 'Sweden', aliases: ['sweden'], center: [15, 62] },
  { name: 'Finland', aliases: ['finland'], center: [26, 64] },
  { name: 'Denmark', aliases: ['denmark'], center: [10, 56] },
  { name: 'Poland', aliases: ['poland'], center: [19, 52] },
  { name: 'Czechia', aliases: ['czechia', 'czech republic'], center: [15, 50] },
  { name: 'Austria', aliases: ['austria'], center: [14, 48] },
  { name: 'Switzerland', aliases: ['switzerland'], center: [8, 47] },
  { name: 'Hungary', aliases: ['hungary'], center: [19, 47] },
  { name: 'Romania', aliases: ['romania'], center: [25, 46] },
  { name: 'Bulgaria', aliases: ['bulgaria'], center: [25, 43] },
  { name: 'Greece', aliases: ['greece'], center: [22, 39] },
  { name: 'Croatia', aliases: ['croatia'], center: [16, 45] },
  { name: 'Serbia', aliases: ['serbia'], center: [21, 44] },
  { name: 'Ukraine', aliases: ['ukraine'], center: [32, 49] },
  { name: 'Russia', aliases: ['russia'], center: [90, 61] },
  { name: 'Turkey', aliases: ['turkey'], center: [35, 39] },
  { name: 'Morocco', aliases: ['morocco'], center: [-7, 32] },
  { name: 'Egypt', aliases: ['egypt'], center: [30, 27] },
  { name: 'Nigeria', aliases: ['nigeria'], center: [8, 10] },
  { name: 'Kenya', aliases: ['kenya'], center: [38, 0] },
  { name: 'South Africa', aliases: ['south africa'], center: [24, -29] },
  { name: 'Ethiopia', aliases: ['ethiopia'], center: [40, 9] },
  { name: 'Saudi Arabia', aliases: ['saudi arabia'], center: [45, 24] },
  { name: 'United Arab Emirates', aliases: ['united arab emirates', 'uae'], center: [54, 24] },
  { name: 'Israel', aliases: ['israel'], center: [35, 31] },
  { name: 'Iraq', aliases: ['iraq'], center: [44, 33] },
  { name: 'Iran', aliases: ['iran'], center: [53, 32] },
  { name: 'India', aliases: ['india'], center: [79, 22] },
  { name: 'Pakistan', aliases: ['pakistan'], center: [69, 30] },
  { name: 'Afghanistan', aliases: ['afghanistan'], center: [67, 34] },
  { name: 'China', aliases: ['china'], center: [104, 35] },
  { name: 'Japan', aliases: ['japan'], center: [138, 37] },
  { name: 'South Korea', aliases: ['south korea', 'korea'], center: [128, 36] },
  { name: 'North Korea', aliases: ['north korea'], center: [127, 40] },
  { name: 'Indonesia', aliases: ['indonesia'], center: [118, -2] },
  { name: 'Philippines', aliases: ['philippines'], center: [122, 12] },
  { name: 'Vietnam', aliases: ['vietnam'], center: [108, 16] },
  { name: 'Thailand', aliases: ['thailand'], center: [101, 15] },
  { name: 'Malaysia', aliases: ['malaysia'], center: [102, 4] },
  { name: 'Australia', aliases: ['australia'], center: [134, -25] },
  { name: 'New Zealand', aliases: ['new zealand'], center: [174, -41] },
  { name: 'Greenland', aliases: ['greenland'], center: [-42, 72] },
]

const CITIES: CityEntry[] = [
  { name: 'New York', country: 'United States of America', aliases: ['new york'], center: [-74, 40.7] },
  { name: 'Washington', country: 'United States of America', aliases: ['washington'], center: [-77, 38.9] },
  { name: 'Los Angeles', country: 'United States of America', aliases: ['los angeles'], center: [-118.2, 34.1] },
  { name: 'Chicago', country: 'United States of America', aliases: ['chicago'], center: [-87.6, 41.9] },
  { name: 'San Francisco', country: 'United States of America', aliases: ['san francisco'], center: [-122.4, 37.8] },
  { name: 'Toronto', country: 'Canada', aliases: ['toronto'], center: [-79.4, 43.7] },
  { name: 'Vancouver', country: 'Canada', aliases: ['vancouver'], center: [-123.1, 49.3] },
  { name: 'Mexico City', country: 'Mexico', aliases: ['mexico city'], center: [-99.1, 19.4] },
  { name: 'Rio de Janeiro', country: 'Brazil', aliases: ['rio de janeiro', 'rio'], center: [-43.2, -22.9] },
  { name: 'São Paulo', country: 'Brazil', aliases: ['são paulo', 'sao paulo'], center: [-46.6, -23.5] },
  { name: 'Buenos Aires', country: 'Argentina', aliases: ['buenos aires'], center: [-58.4, -34.6] },
  { name: 'Santiago', country: 'Chile', aliases: ['santiago'], center: [-70.7, -33.4] },
  { name: 'Bogotá', country: 'Colombia', aliases: ['bogotá', 'bogota'], center: [-74.1, 4.7] },
  { name: 'Lima', country: 'Peru', aliases: ['lima'], center: [-77, -12] },
  { name: 'London', country: 'United Kingdom', aliases: ['london'], center: [-0.1, 51.5] },
  { name: 'Edinburgh', country: 'United Kingdom', aliases: ['edinburgh'], center: [-3.2, 55.9] },
  { name: 'Paris', country: 'France', aliases: ['paris'], center: [2.3, 48.9] },
  { name: 'Berlin', country: 'Germany', aliases: ['berlin'], center: [13.4, 52.5] },
  { name: 'Munich', country: 'Germany', aliases: ['munich'], center: [11.6, 48.1] },
  { name: 'Rome', country: 'Italy', aliases: ['rome'], center: [12.5, 41.9] },
  { name: 'Milan', country: 'Italy', aliases: ['milan'], center: [9.2, 45.5] },
  { name: 'Madrid', country: 'Spain', aliases: ['madrid'], center: [-3.7, 40.4] },
  { name: 'Barcelona', country: 'Spain', aliases: ['barcelona'], center: [2.2, 41.4] },
  { name: 'Lisbon', country: 'Portugal', aliases: ['lisbon'], center: [-9.1, 38.7] },
  { name: 'Amsterdam', country: 'Netherlands', aliases: ['amsterdam'], center: [4.9, 52.4] },
  { name: 'Brussels', country: 'Belgium', aliases: ['brussels'], center: [4.4, 50.8] },
  { name: 'Dublin', country: 'Ireland', aliases: ['dublin'], center: [-6.3, 53.3] },
  { name: 'Oslo', country: 'Norway', aliases: ['oslo'], center: [10.8, 59.9] },
  { name: 'Stockholm', country: 'Sweden', aliases: ['stockholm'], center: [18.1, 59.3] },
  { name: 'Helsinki', country: 'Finland', aliases: ['helsinki'], center: [25, 60.2] },
  { name: 'Copenhagen', country: 'Denmark', aliases: ['copenhagen'], center: [12.6, 55.7] },
  { name: 'Warsaw', country: 'Poland', aliases: ['warsaw'], center: [21, 52.2] },
  { name: 'Prague', country: 'Czechia', aliases: ['prague'], center: [14.4, 50.1] },
  { name: 'Vienna', country: 'Austria', aliases: ['vienna'], center: [16.4, 48.2] },
  { name: 'Athens', country: 'Greece', aliases: ['athens'], center: [23.7, 38] },
  { name: 'Kyiv', country: 'Ukraine', aliases: ['kyiv', 'kiev'], center: [30.5, 50.5] },
  { name: 'Moscow', country: 'Russia', aliases: ['moscow'], center: [37.6, 55.8] },
  { name: 'Istanbul', country: 'Turkey', aliases: ['istanbul'], center: [29, 41] },
  { name: 'Cairo', country: 'Egypt', aliases: ['cairo'], center: [31.2, 30] },
  { name: 'Lagos', country: 'Nigeria', aliases: ['lagos'], center: [3.4, 6.5] },
  { name: 'Nairobi', country: 'Kenya', aliases: ['nairobi'], center: [36.8, -1.3] },
  { name: 'Cape Town', country: 'South Africa', aliases: ['cape town'], center: [18.4, -33.9] },
  { name: 'Johannesburg', country: 'South Africa', aliases: ['johannesburg'], center: [28, -26.2] },
  { name: 'Dubai', country: 'United Arab Emirates', aliases: ['dubai'], center: [55.3, 25.2] },
  { name: 'Jerusalem', country: 'Israel', aliases: ['jerusalem'], center: [35.2, 31.8] },
  { name: 'Tehran', country: 'Iran', aliases: ['tehran'], center: [51.4, 35.7] },
  { name: 'Mumbai', country: 'India', aliases: ['mumbai', 'bombay'], center: [72.9, 19.1] },
  { name: 'New Delhi', country: 'India', aliases: ['new delhi', 'delhi'], center: [77.2, 28.6] },
  { name: 'Karachi', country: 'Pakistan', aliases: ['karachi'], center: [67, 24.9] },
  { name: 'Beijing', country: 'China', aliases: ['beijing'], center: [116.4, 39.9] },
  { name: 'Shanghai', country: 'China', aliases: ['shanghai'], center: [121.5, 31.2] },
  { name: 'Hong Kong', country: 'China', aliases: ['hong kong'], center: [114.2, 22.3] },
  { name: 'Tokyo', country: 'Japan', aliases: ['tokyo'], center: [139.7, 35.7] },
  { name: 'Seoul', country: 'South Korea', aliases: ['seoul'], center: [127, 37.6] },
  { name: 'Jakarta', country: 'Indonesia', aliases: ['jakarta'], center: [106.8, -6.2] },
  { name: 'Manila', country: 'Philippines', aliases: ['manila'], center: [121, 14.6] },
  { name: 'Bangkok', country: 'Thailand', aliases: ['bangkok'], center: [100.5, 13.8] },
  { name: 'Hanoi', country: 'Vietnam', aliases: ['hanoi'], center: [105.8, 21] },
  { name: 'Sydney', country: 'Australia', aliases: ['sydney'], center: [151.2, -33.9] },
  { name: 'Melbourne', country: 'Australia', aliases: ['melbourne'], center: [145, -37.8] },
  { name: 'Auckland', country: 'New Zealand', aliases: ['auckland'], center: [174.8, -36.9] },
]

function escape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasAlias(text: string, alias: string): number {
  const pattern = new RegExp(`(^|[^a-z0-9])${escape(alias)}(?=$|[^a-z0-9])`, 'i')
  const match = pattern.exec(text)
  return match?.index ?? -1
}

/** Every distinct location mention in a block of narration, in reading order. */
export function findPlaces(text: string): PlaceMatch[] {
  const matches: PlaceMatch[] = []
  const seen = new Set<string>()
  for (const country of COUNTRIES) {
    let best = -1
    for (const alias of country.aliases) {
      const index = hasAlias(text, alias)
      if (index >= 0 && (best < 0 || index < best)) best = index
    }
    if (best >= 0) {
      const key = `country:${country.name}`
      if (!seen.has(key)) {
        seen.add(key)
        matches.push({ country: country.name, label: country.name, center: country.center, index: best })
      }
    }
  }
  for (const city of CITIES) {
    let best = -1
    for (const alias of city.aliases) {
      const index = hasAlias(text, alias)
      if (index >= 0 && (best < 0 || index < best)) best = index
    }
    if (best >= 0) {
      const country = COUNTRIES.find((entry) => entry.name === city.country)
      const key = `city:${city.name}`
      if (!seen.has(key)) {
        seen.add(key)
        matches.push({
          country: city.country,
          label: city.name,
          center: country?.center ?? city.center,
          pin: city.center,
          pinLabel: city.name,
          index: best,
        })
      }
    }
  }
  return matches.sort((left, right) => left.index - right.index)
}

/** First or earliest location mention in a block of narration. */
export function findPlace(text: string): PlaceMatch | null {
  return findPlaces(text)[0] ?? null
}

function countryForName(name: string): CountryEntry | null {
  const needle = name.trim().toLowerCase()
  if (!needle) return null
  return (
    COUNTRIES.find(
      (country) =>
        country.name.toLowerCase() === needle || country.aliases.some((alias) => alias.toLowerCase() === needle),
    ) ?? null
  )
}

const geocodeCache = new Map<string, Promise<PlaceMatch | null>>()

interface NominatimResult {
  lat?: string
  lon?: string
  name?: string
  display_name?: string
  address?: { country?: string; city?: string; town?: string; village?: string }
}

/**
 * Nominatim is only a fallback for places the bundled index does not know.
 * It needs no key and is bounded to a short timeout so a slow geocoder can
 * never hold up an edit.
 */
export function geocodePlace(query: string): Promise<PlaceMatch | null> {
  const cleaned = query
    .replace(/\b(?:city|map|location|scene|shot|footage)\b/gi, ' ')
    .replace(/[^\p{L}\p{N}\s,'.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90)
  if (cleaned.length < 3) return Promise.resolve(null)
  const cached = geocodeCache.get(cleaned.toLowerCase())
  if (cached) return cached

  const task = (async (): Promise<PlaceMatch | null> => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2_500)
    try {
      const params = new URLSearchParams({
        q: cleaned,
        format: 'jsonv2',
        limit: '1',
        addressdetails: '1',
        'accept-language': 'en',
      })
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
        headers: { accept: 'application/json' },
        signal: controller.signal,
      })
      if (!response.ok) return null
      const payload: unknown = await response.json()
      if (!Array.isArray(payload) || payload.length === 0) return null
      const first = payload[0] as NominatimResult
      const lat = Number.parseFloat(first.lat ?? '')
      const lon = Number.parseFloat(first.lon ?? '')
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
      const countryName = first.address?.country ?? ''
      const country = countryForName(countryName)
      const label =
        first.address?.city ||
        first.address?.town ||
        first.address?.village ||
        first.name ||
        first.display_name?.split(',')[0] ||
        cleaned
      return {
        country: country?.name ?? countryName ?? 'World',
        label,
        center: [lon, lat],
        pin: [lon, lat],
        pinLabel: label,
        index: 0,
      }
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  })()

  geocodeCache.set(cleaned.toLowerCase(), task)
  return task
}
