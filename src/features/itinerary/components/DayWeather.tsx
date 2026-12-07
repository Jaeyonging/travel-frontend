import Icon from '@/components/icon'
import type { TripWeatherDay } from '@/types'
import { WEATHER_ICON } from '../utils/weather'

export interface DayWeatherProps {
  /** 그날 예보. 예보 범위 밖이면 available=false */
  weather?: TripWeatherDay
  /** 아직 예보가 안 나오는 앞날인지 (지난 날은 아무것도 안 보인다) */
  upcoming: boolean
}

/** 하루 날씨 한 줄 — 그날 들르는 곳들의 좌표 기준 */
export default function DayWeather({ weather, upcoming }: DayWeatherProps) {
  const s = weather?.available ? weather.summary : undefined
  if (!s) {
    if (!upcoming) return null
    return (
      <p className="mx-5 mt-3 flex items-center gap-1.5 text-[12px] font-semibold text-ink-500">
        <Icon name="cloud-sun" size={14} />
        날씨는 16일 전부터 보여요
      </p>
    )
  }
  const alerts = weather?.alerts ?? []
  return (
    <div className="surface mx-5 mt-3 px-4 py-3">
      <div className="flex items-center gap-3">
      <Icon name={WEATHER_ICON[s.kind]} size={26} strokeWidth={1.9} className="shrink-0 text-brand-600" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-extrabold tracking-tight text-ink-900">
          {s.label}
          <span className="ml-2 tabular-nums">
            {Math.round(s.tmin)}° / {Math.round(s.tmax)}°
          </span>
        </p>
        <p className="mt-0.5 text-[11.5px] font-semibold tabular-nums text-ink-500">
          {s.pop !== null && `강수 ${s.pop}%`}
          {s.snowCm >= 1 && ` · 눈 ${Math.round(s.snowCm)}cm`}
          {s.windMax !== null && s.windMax >= 10 && ` · 바람 ${Math.round(s.windMax)}m/s`}
          {weather?.source && <span className="ml-1.5 font-medium text-ink-300">{weather.source}</span>}
        </p>
      </div>
      {s.cautions.length > 0 && (
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11.5px] font-extrabold text-amber-700">
          <Icon name="alert" size={13} strokeWidth={2.2} />
          {s.cautions.join(' · ')}
        </span>
      )}
      </div>
      {alerts.length > 0 && (
        <p className="mt-2.5 flex items-center gap-1.5 border-t border-ink-100 pt-2.5 text-[12.5px] font-extrabold text-coral-600">
          <Icon name="alert" size={14} strokeWidth={2.2} className="shrink-0" />
          {alerts.join(' · ')}
        </p>
      )}
    </div>
  )
}
