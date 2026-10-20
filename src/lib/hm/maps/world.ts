import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  Geometry,
  MultiLineString,
} from 'geojson'
import { feature, mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import countriesTopology from 'world-atlas/countries-110m.json'
import landTopology from 'world-atlas/land-110m.json'

interface CountryProperties {
  name?: string
}

type CountriesAtlas = Topology<{ countries: GeometryCollection<CountryProperties> }>
type LandAtlas = Topology<{ land: GeometryCollection }>

const countriesAtlas = countriesTopology as CountriesAtlas
const landAtlas = landTopology as LandAtlas

export type CountryFeature = Feature<Geometry, CountryProperties>

export const COUNTRY_FEATURES: CountryFeature[] = (
  feature(countriesAtlas, countriesAtlas.objects.countries) as FeatureCollection<Geometry, CountryProperties>
).features

export const LAND: FeatureCollection<Geometry, GeoJsonProperties> = feature(
  landAtlas,
  landAtlas.objects.land,
) as unknown as FeatureCollection<Geometry, GeoJsonProperties>

export const COUNTRY_BORDERS: MultiLineString = mesh(
  countriesAtlas,
  countriesAtlas.objects.countries,
  (a, b) => a !== b,
) as MultiLineString

const ALIASES: Record<string, string> = {
  us: 'united states of america',
  usa: 'united states of america',
  'united states': 'united states of america',
  uk: 'united kingdom',
  'great britain': 'united kingdom',
  britain: 'united kingdom',
  uae: 'united arab emirates',
  'czech republic': 'czechia',
  burma: 'myanmar',
  holland: 'netherlands',
  'ivory coast': "côte d'ivoire",
  swaziland: 'eswatini',
}

/** Resolve common Natural Earth names, including loose "United States" style matches. */
export function findCountry(name: string): CountryFeature | undefined {
  const needle = name.trim().toLowerCase().replace(/[.]/g, '')
  if (!needle) return undefined
  const canonical = ALIASES[needle] ?? needle
  const exact = COUNTRY_FEATURES.find(
    (country) => country.properties?.name?.toLowerCase() === canonical,
  )
  if (exact) return exact
  if (canonical.length < 4) return undefined
  return COUNTRY_FEATURES.find((country) => {
    const value = country.properties?.name?.toLowerCase()
    return Boolean(value && (value.includes(canonical) || canonical.includes(value)))
  })
}
