import type { City } from '../cities'
import { usePolled } from '../usePolled'

// a weather station of the water police at the lake
const LAKE_URL = 'https://tecdottir.metaodi.ch/measurements/mythenquai?sort=timestamp_cet%20desc&limit=1'
const REFRESH_MS = 10 * 60_000

type Measurement = { value: number }
type LakeWeather = {
  result: {
    values: Record<'air_temperature' | 'water_temperature' | 'windchill' | 'precipitation' | 'wind_speed_avg_10min', Measurement>
  }[]
}
type ModeledWeather = { current: { temperature_2m: number; apparent_temperature: number; precipitation: number; wind_speed_10m: number } }

export type CurrentWeather = { temperature: number; feelsLike: number; isRaining: boolean; /** Meters per second. */ windSpeed: number; lakeTemperature?: number }

/** Returns the weather of a city, which is measured in Zurich and modeled elsewhere. */
export function useCurrentWeather({ id, mainStation: [longitude, latitude] }: City): CurrentWeather | null {
  const hasStation = id === 'zurich'
  const measured = usePolled<LakeWeather>(hasStation ? LAKE_URL : null, REFRESH_MS)?.result[0]?.values
  const modeledUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,precipitation,wind_speed_10m&wind_speed_unit=ms`
  const modeled = usePolled<ModeledWeather>(hasStation ? null : modeledUrl, REFRESH_MS)?.current

  if (measured) {
    return {
      temperature: measured.air_temperature.value,
      feelsLike: measured.windchill.value,
      isRaining: measured.precipitation.value > 0,
      windSpeed: measured.wind_speed_avg_10min.value,
      lakeTemperature: measured.water_temperature.value,
    }
  }
  if (modeled) {
    return {
      temperature: modeled.temperature_2m,
      feelsLike: modeled.apparent_temperature,
      isRaining: modeled.precipitation > 0,
      windSpeed: modeled.wind_speed_10m,
    }
  }
  return null
}
