import type {
  AirQuality,
  OpenMeteoDaily,
  OpenMeteoForecast,
  OpenMeteoHourly,
  Place,
  WeatherBundle,
} from '../types';
import { POPULAR_CITIES, matchPopular, popularCityToPlace } from './cities';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const REVERSE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

const CURRENT_FIELDS = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'is_day',
  'precipitation',
  'rain',
  'showers',
  'snowfall',
  'weather_code',
  'cloud_cover',
  'surface_pressure',
  'wind_speed_10m',
  'wind_direction_10m',
  'wind_gusts_10m',
  'uv_index',
].join(',');

const HOURLY_FIELDS = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'precipitation_probability',
  'precipitation',
  'weather_code',
  'cloud_cover',
  'visibility',
  'wind_speed_10m',
  'uv_index',
  'is_day',
].join(',');

const DAILY_FIELDS = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'apparent_temperature_max',
  'apparent_temperature_min',
  'sunrise',
  'sunset',
  'daylight_duration',
  'uv_index_max',
  'precipitation_sum',
  'precipitation_probability_max',
  'wind_speed_10m_max',
].join(',');

const CACHE_TTL_MS = 5 * 60 * 1000;

interface SingleCacheEntry {
  data: WeatherBundle;
  cachedAt: number;
}

const weatherCache = new Map<string, SingleCacheEntry>();
let exploreCache: { data: WeatherBundle[]; cachedAt: number } | null = null;

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new Error('We couldn’t reach the weather service. Check your connection and try again.');
  }
  if (!response.ok) {
    throw new Error('The weather service is taking a breather. Please try again in a moment.');
  }
  return (await response.json()) as T;
}

function buildForecastUrl(latitude: string, longitude: string): string {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: CURRENT_FIELDS,
    hourly: HOURLY_FIELDS,
    daily: DAILY_FIELDS,
    timezone: 'auto',
    forecast_days: '7',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
  });
  return `${FORECAST_URL}?${params.toString()}`;
}

function buildAirUrl(latitude: string, longitude: string): string {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: 'us_aqi,pm2_5',
    timezone: 'auto',
  });
  return `${AIR_URL}?${params.toString()}`;
}

interface RawAirCurrent {
  us_aqi?: number | null;
  pm2_5?: number | null;
}

interface RawAirResponse {
  current?: RawAirCurrent;
}

function finiteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function extractAir(raw: RawAirResponse | null | undefined): AirQuality {
  const current = raw?.current;
  return {
    usAqi: finiteOrNull(current?.us_aqi),
    pm25: finiteOrNull(current?.pm2_5),
  };
}

function airAt(raw: RawAirResponse | RawAirResponse[] | null | undefined, index: number): AirQuality {
  if (!raw) return { usAqi: null, pm25: null };
  if (Array.isArray(raw)) return extractAir(raw[index]);
  return index === 0 ? extractAir(raw) : { usAqi: null, pm25: null };
}

function validateForecast(raw: OpenMeteoForecast | undefined): OpenMeteoForecast {
  if (!raw || !raw.current || !raw.hourly || !raw.daily) {
    throw new Error('The weather service returned an incomplete forecast. Please try again.');
  }
  if (!Array.isArray(raw.hourly.time) || !Array.isArray(raw.daily.time)) {
    throw new Error('The weather service returned an incomplete forecast. Please try again.');
  }
  return raw;
}

function normalizeForecast(raw: OpenMeteoForecast): OpenMeteoForecast {
  const hourly: OpenMeteoHourly = {
    ...raw.hourly,
    precipitation_probability: raw.hourly.precipitation_probability ?? [],
    uv_index: raw.hourly.uv_index ?? [],
    visibility: raw.hourly.visibility ?? [],
  };
  const daily: OpenMeteoDaily = {
    ...raw.daily,
    precipitation_probability_max: raw.daily.precipitation_probability_max ?? [],
    uv_index_max: raw.daily.uv_index_max ?? [],
    daylight_duration: raw.daily.daylight_duration ?? [],
  };
  return { ...raw, hourly, daily };
}

function buildBundle(place: Place, rawForecast: OpenMeteoForecast | undefined, air: AirQuality, fetchedAt: number): WeatherBundle {
  const raw = normalizeForecast(validateForecast(rawForecast));
  return {
    place,
    fetchedAt,
    timezone: raw.timezone,
    timezoneAbbreviation: raw.timezone_abbreviation,
    utcOffsetSeconds: raw.utc_offset_seconds,
    current: raw.current,
    hourly: raw.hourly,
    daily: raw.daily,
    air,
  };
}

function cacheKey(place: Place): string {
  return `${place.latitude.toFixed(3)},${place.longitude.toFixed(3)}`;
}

export async function fetchWeather(place: Place, options: { force?: boolean } = {}): Promise<WeatherBundle> {
  const key = cacheKey(place);
  const cached = weatherCache.get(key);
  const now = Date.now();
  if (!options.force && cached && now - cached.cachedAt < CACHE_TTL_MS) {
    return { ...cached.data, place, fetchedAt: cached.cachedAt };
  }

  const latitude = String(place.latitude);
  const longitude = String(place.longitude);
  const [forecastResult, airResult] = await Promise.all([
    getJson<OpenMeteoForecast>(buildForecastUrl(latitude, longitude)),
    getJson<RawAirResponse>(buildAirUrl(latitude, longitude)).catch(() => null),
  ]);

  const bundle = buildBundle(place, forecastResult, extractAir(airResult), Date.now());
  weatherCache.set(key, { data: bundle, cachedAt: bundle.fetchedAt });
  return bundle;
}

export async function fetchExploreWeather(options: { force?: boolean } = {}): Promise<WeatherBundle[]> {
  const now = Date.now();
  if (!options.force && exploreCache && now - exploreCache.cachedAt < CACHE_TTL_MS) {
    return exploreCache.data;
  }

  const latitudes = POPULAR_CITIES.map((city) => city.latitude).join(',');
  const longitudes = POPULAR_CITIES.map((city) => city.longitude).join(',');
  const [forecastResult, airResult] = await Promise.all([
    getJson<OpenMeteoForecast[] | OpenMeteoForecast>(buildForecastUrl(latitudes, longitudes)),
    getJson<RawAirResponse[] | RawAirResponse>(buildAirUrl(latitudes, longitudes)).catch(() => null),
  ]);

  const forecasts = Array.isArray(forecastResult) ? forecastResult : [forecastResult];
  if (forecasts.length !== POPULAR_CITIES.length) {
    throw new Error('The weather service returned an incomplete forecast. Please try again.');
  }

  const fetchedAt = Date.now();
  const bundles = POPULAR_CITIES.map((city, index) =>
    buildBundle(popularCityToPlace(city), forecasts[index], airAt(airResult, index), fetchedAt),
  );

  exploreCache = { data: bundles, cachedAt: fetchedAt };
  return bundles;
}

interface GeoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country_code?: string;
  country?: string;
  admin1?: string;
  timezone?: string;
}

interface GeoResponse {
  results?: GeoResult[];
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const params = new URLSearchParams({
    name: trimmed,
    count: '7',
    language: 'en',
    format: 'json',
  });
  const data = await getJson<GeoResponse>(`${GEOCODING_URL}?${params.toString()}`, signal);
  const results = data.results ?? [];
  const seen = new Set<string>();
  const places: Place[] = [];

  for (const result of results) {
    if (!result || !result.name) continue;
    if (!Number.isFinite(result.latitude) || !Number.isFinite(result.longitude)) continue;
    const countryCode = (result.country_code ?? '').toUpperCase();
    const popular = matchPopular(result.name, countryCode, result.latitude, result.longitude);
    const place: Place = popular
      ? popularCityToPlace(popular)
      : {
          id: `geo-${result.id}`,
          name: result.name,
          admin1: result.admin1,
          country: result.country ?? '',
          countryCode,
          latitude: result.latitude,
          longitude: result.longitude,
          timezone: result.timezone,
        };
    if (seen.has(place.id)) continue;
    seen.add(place.id);
    places.push(place);
    if (places.length >= 6) break;
  }

  return places;
}

interface ReverseGeoResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
  countryCode?: string;
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<Place> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    localityLanguage: 'en',
  });

  let data: ReverseGeoResponse | null = null;
  try {
    data = await getJson<ReverseGeoResponse>(`${REVERSE_URL}?${params.toString()}`);
  } catch {
    data = null;
  }

  const name = data?.city || data?.locality || data?.principalSubdivision || 'Your location';
  const admin1 =
    data?.principalSubdivision && data.principalSubdivision.toLowerCase() !== name.toLowerCase()
      ? data.principalSubdivision
      : undefined;

  return {
    id: `geo-${latitude.toFixed(3)}_${longitude.toFixed(3)}`,
    name,
    admin1,
    country: data?.countryName ?? '',
    countryCode: (data?.countryCode ?? '').toUpperCase(),
    latitude,
    longitude,
  };
}
