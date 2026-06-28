type WeatherProps = {
  city: string
  condition: string
  temperatureC: number
}

const ICONS: Record<string, string> = {
  Sunny: '☀️',
  Cloudy: '☁️',
  Rainy: '🌧️',
  Windy: '💨',
  Snowy: '❄️',
}

// Rendered from the `getWeather` tool result (generative UI).
export function Weather({ city, condition, temperatureC }: WeatherProps) {
  return (
    <div className="mt-1 w-full max-w-xs rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 p-4 text-white shadow">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm opacity-90">{city}</div>
          <div className="text-3xl font-semibold">{temperatureC}&deg;C</div>
          <div className="text-sm opacity-90">{condition}</div>
        </div>
        <div className="text-4xl">{ICONS[condition] ?? '🌡️'}</div>
      </div>
    </div>
  )
}
