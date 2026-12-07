import type { IconName } from '@/components/icon'
import type { PlaceWeather, WeatherKind } from '@/types'

export const WEATHER_ICON: Record<WeatherKind, IconName> = {
  sun: 'sun',
  partly: 'cloud-sun',
  cloud: 'cloud',
  fog: 'fog',
  rain: 'rain',
  snow: 'snow',
  storm: 'storm',
}

export interface HourWeather {
  kind: WeatherKind
  temp: number
  pop: number | null
}

export const isWet = (kind: WeatherKind) => kind === 'rain' || kind === 'snow' || kind === 'storm'

/** 장소에 도착하는 시각("HH:MM")에 가장 가까운 시간대 날씨. 시간대 자료가 없으면 undefined */
export function weatherAt(place: PlaceWeather | undefined, startTime: string): HourWeather | undefined {
  if (!place?.hours.length) return undefined
  const hour = Number(startTime.slice(0, 2)) + (Number(startTime.slice(3, 5)) >= 30 ? 1 : 0)
  let best = place.hours[0]
  for (const h of place.hours) if (Math.abs(h.h - hour) < Math.abs(best.h - hour)) best = h
  return { kind: best.kind, temp: best.temp, pop: best.pop }
}
