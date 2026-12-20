export type WeatherKind =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunder';

export type SkyTheme =
  | 'clear-day'
  | 'clear-night'
  | 'partly-day'
  | 'partly-night'
  | 'cloudy-day'
  | 'cloudy-night'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunder';

export interface WeatherInfo {
  label: string;
  kind: WeatherKind;
  theme: SkyTheme;
}

const THUNDER_CODES = new Set([95, 96, 99]);
const RAIN_CODES = new Set([61, 63, 65, 66, 67, 80, 81, 82]);
const DRIZZLE_CODES = new Set([51, 53, 55, 56, 57]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
const FOG_CODES = new Set([45, 48]);

export function isThunderCode(code: number): boolean {
  return THUNDER_CODES.has(code);
}

export function isWetKind(kind: WeatherKind): boolean {
  return kind === 'rain' || kind === 'drizzle' || kind === 'thunder';
}

function themeFor(kind: WeatherKind, isDay: boolean): SkyTheme {
  switch (kind) {
    case 'clear':
      return isDay ? 'clear-day' : 'clear-night';
    case 'partly-cloudy':
      return isDay ? 'partly-day' : 'partly-night';
    case 'cloudy':
      return isDay ? 'cloudy-day' : 'cloudy-night';
    default:
      return kind;
  }
}

export function getWeatherInfo(code: number, isDay = true): WeatherInfo {
  let label = 'Unsettled';
  let kind: WeatherKind = 'cloudy';

  if (code === 0) {
    label = isDay ? 'Clear sky' : 'Clear night';
    kind = 'clear';
  } else if (code === 1) {
    label = isDay ? 'Mainly clear' : 'Mostly clear';
    kind = 'clear';
  } else if (code === 2) {
    label = 'Partly cloudy';
    kind = 'partly-cloudy';
  } else if (code === 3) {
    label = 'Overcast';
    kind = 'cloudy';
  } else if (FOG_CODES.has(code)) {
    label = code === 48 ? 'Rime fog' : 'Fog';
    kind = 'fog';
  } else if (DRIZZLE_CODES.has(code)) {
    label = code === 51 ? 'Light drizzle' : code === 55 ? 'Dense drizzle' : code >= 56 ? 'Freezing drizzle' : 'Drizzle';
    kind = 'drizzle';
  } else if (RAIN_CODES.has(code)) {
    if (code === 61) label = 'Light rain';
    else if (code === 63) label = 'Moderate rain';
    else if (code === 65) label = 'Heavy rain';
    else if (code === 66 || code === 67) label = 'Freezing rain';
    else if (code === 80) label = 'Light showers';
    else if (code === 81) label = 'Rain showers';
    else label = 'Heavy showers';
    kind = 'rain';
  } else if (SNOW_CODES.has(code)) {
    if (code === 71) label = 'Light snow';
    else if (code === 73) label = 'Snow';
    else if (code === 75) label = 'Heavy snow';
    else if (code === 77) label = 'Snow grains';
    else if (code === 85) label = 'Light snow showers';
    else if (code === 86) label = 'Snow showers';
    kind = 'snow';
  } else if (THUNDER_CODES.has(code)) {
    if (code === 95) label = 'Thunderstorm';
    else if (code === 96) label = 'Thunderstorm with hail';
    else label = 'Severe thunderstorm';
    kind = 'thunder';
  }

  return { label, kind, theme: themeFor(kind, isDay) };
}

export function themeForWeather(code: number, isDay: boolean): SkyTheme {
  return getWeatherInfo(code, isDay).theme;
}

export type AqiTone = 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'very-unhealthy' | 'hazardous' | 'unknown';

export interface AqiInfo {
  label: string;
  short: string;
  tone: AqiTone;
  advice: string;
}

export function aqiInfo(aqi: number | null | undefined): AqiInfo {
  if (aqi == null || !Number.isFinite(aqi)) {
    return {
      label: 'Not available',
      short: 'Unavailable',
      tone: 'unknown',
      advice: 'Air quality data is unavailable for this location right now.',
    };
  }
  if (aqi <= 50) {
    return { label: 'Good', short: 'Good', tone: 'good', advice: 'Air is clean — breathe easy.' };
  }
  if (aqi <= 100) {
    return { label: 'Moderate', short: 'Moderate', tone: 'moderate', advice: 'Air is acceptable for most people.' };
  }
  if (aqi <= 150) {
    return {
      label: 'Unhealthy for sensitive groups',
      short: 'Sensitive groups',
      tone: 'sensitive',
      advice: 'Sensitive groups should ease up on time outdoors.',
    };
  }
  if (aqi <= 200) {
    return { label: 'Unhealthy', short: 'Unhealthy', tone: 'unhealthy', advice: 'Limit time outdoors and mask up.' };
  }
  if (aqi <= 300) {
    return {
      label: 'Very unhealthy',
      short: 'Very unhealthy',
      tone: 'very-unhealthy',
      advice: 'Avoid outdoor exertion and keep windows closed.',
    };
  }
  return {
    label: 'Hazardous',
    short: 'Hazardous',
    tone: 'hazardous',
    advice: 'Stay indoors and keep the air you breathe filtered.',
  };
}

export interface UvInfo {
  label: string;
  advice: string;
}

export function uvInfo(uv: number | null | undefined): UvInfo {
  const value = uv ?? 0;
  if (value < 3) return { label: 'Low', advice: 'No protection needed.' };
  if (value < 6) return { label: 'Moderate', advice: 'Sunscreen is a good idea around midday.' };
  if (value < 8) return { label: 'High', advice: 'Sunscreen, hat and shade advised.' };
  if (value < 11) return { label: 'Very high', advice: 'Extra protection needed — seek shade.' };
  return { label: 'Extreme', advice: 'Avoid direct sun during midday.' };
}

export interface HumidityInfo {
  label: string;
  meter: number;
}

export function humidityInfo(humidity: number): HumidityInfo {
  if (humidity < 30) return { label: 'Dry', meter: 58 };
  if (humidity <= 50) return { label: 'Comfortable', meter: 100 };
  if (humidity <= 65) return { label: 'Moderate', meter: 84 };
  if (humidity <= 80) return { label: 'Humid', meter: 60 };
  return { label: 'Very humid', meter: 35 };
}

export function windInfo(speed: number): string {
  if (speed < 2) return 'Calm';
  if (speed < 12) return 'Light breeze';
  if (speed < 20) return 'Gentle breeze';
  if (speed < 30) return 'Breezy';
  if (speed < 40) return 'Windy';
  return 'Strong wind';
}

export function rainChanceInfo(chance: number): string {
  if (chance < 10) return 'Unlikely in the next 6 hours';
  if (chance < 30) return 'A slight chance in the next 6 hours';
  if (chance < 50) return 'A shower is possible in the next 6 hours';
  if (chance < 70) return 'Showers are likely in the next 6 hours';
  return 'Rain is likely — keep rain gear close';
}

export function feelsLikeInfo(apparent: number, actual: number): string {
  const diff = apparent - actual;
  if (Math.abs(diff) < 1) return 'Close to the actual temperature';
  const rounded = Math.round(Math.abs(diff));
  return `Feels ${rounded}° ${diff > 0 ? 'warmer' : 'cooler'} than actual`;
}
