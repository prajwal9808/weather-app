import { clamp } from './format';
import { getWeatherInfo, isThunderCode } from './weather';

export type FactorKey = 'comfort' | 'rain' | 'wind' | 'uv' | 'air';

export type BandKey = 'excellent' | 'good' | 'fair' | 'poor' | 'unfavourable';

export type ScoreCap = 'thunder' | 'heavy-rain' | 'extreme-temp' | 'unhealthy-air' | 'very-unhealthy-air';

export type ScoreFactors = Record<FactorKey, number>;

export interface FactorMeta {
  key: FactorKey;
  label: string;
  weight: number;
  description: string;
}

export const FACTOR_META: readonly FactorMeta[] = [
  {
    key: 'comfort',
    label: 'Comfort',
    weight: 0.3,
    description: 'How the temperature actually feels on your skin.',
  },
  {
    key: 'rain',
    label: 'Rain risk',
    weight: 0.25,
    description: 'Shower chances and rainfall over the next few hours.',
  },
  {
    key: 'wind',
    label: 'Wind',
    weight: 0.15,
    description: 'Sustained breeze and gusts that could get in the way.',
  },
  {
    key: 'uv',
    label: 'UV index',
    weight: 0.15,
    description: 'How strong the sun’s rays are while you’re out.',
  },
  {
    key: 'air',
    label: 'Air quality',
    weight: 0.15,
    description: 'US AQI — how easy it is to breathe outside.',
  },
];

export interface ScoreBand {
  key: BandKey;
  label: string;
  min: number;
  max: number;
  blurb: string;
}

export const SCORE_BANDS: readonly ScoreBand[] = [
  { key: 'excellent', label: 'Excellent', min: 85, max: 100, blurb: 'Make the most of it' },
  { key: 'good', label: 'Good', min: 70, max: 84, blurb: 'A solid day to get out' },
  { key: 'fair', label: 'Fair', min: 50, max: 69, blurb: 'Plan around the weather' },
  { key: 'poor', label: 'Poor', min: 30, max: 49, blurb: 'Keep plans flexible' },
  { key: 'unfavourable', label: 'Unfavourable', min: 0, max: 29, blurb: 'Better indoors today' },
];

export function bandFor(score: number): BandKey {
  const rounded = clamp(Math.round(score), 0, 100);
  const band = SCORE_BANDS.find((candidate) => rounded >= candidate.min && rounded <= candidate.max);
  return band?.key ?? 'unfavourable';
}

export function bandInfo(key: BandKey): ScoreBand {
  return SCORE_BANDS.find((band) => band.key === key) ?? SCORE_BANDS[SCORE_BANDS.length - 1];
}

export function factorScore(factors: ScoreFactors, key: FactorKey): number {
  return factors[key];
}

const CAP_CEILING: Record<ScoreCap, number> = {
  thunder: 45,
  'heavy-rain': 45,
  'extreme-temp': 45,
  'unhealthy-air': 69,
  'very-unhealthy-air': 35,
};

type Point = readonly [number, number];

/** Piecewise-linear mapping between input values and a 0–100 sub-score. */
function interpolate(value: number, points: readonly Point[]): number {
  if (!Number.isFinite(value)) return points[0][1];
  if (value <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i += 1) {
    const [x1, y1] = points[i];
    const [x0, y0] = points[i - 1];
    if (value <= x1) {
      const ratio = (value - x0) / (x1 - x0);
      return y0 + (y1 - y0) * ratio;
    }
  }
  return points[points.length - 1][1];
}

function toScore(value: number): number {
  return Math.round(clamp(value, 0, 100));
}

const COMFORT_CURRENT: readonly Point[] = [
  [-15, 5],
  [0, 22],
  [8, 45],
  [14, 72],
  [18, 90],
  [21, 100],
  [27, 100],
  [30, 88],
  [33, 72],
  [36, 48],
  [39, 25],
  [43, 5],
  [48, 0],
];

const COMFORT_DAILY: readonly Point[] = [
  [-15, 5],
  [0, 20],
  [8, 42],
  [14, 68],
  [19, 88],
  [23, 100],
  [28, 100],
  [31, 88],
  [34, 70],
  [37, 45],
  [41, 15],
  [46, 0],
];

export function scoreComfort(apparentTemperature: number, mode: 'current' | 'daily' = 'current'): number {
  return toScore(interpolate(apparentTemperature, mode === 'daily' ? COMFORT_DAILY : COMFORT_CURRENT));
}

export function scoreRainCurrent(rainChanceNext6h: number, precipitationNow: number, weatherCode: number): number {
  const { kind } = getWeatherInfo(weatherCode, true);
  let score = 100;
  score -= clamp(rainChanceNext6h, 0, 100) * 0.55;
  score -= clamp(precipitationNow, 0, 10) * 28;
  if (isThunderCode(weatherCode)) score -= 32;
  else if (kind === 'rain') score -= 25;
  else if (kind === 'drizzle') score -= 14;
  return toScore(score);
}

export function scoreRainDaily(rainChanceMax: number, precipitationSum: number, weatherCode: number): number {
  const { kind } = getWeatherInfo(weatherCode, true);
  let score = 100;
  score -= clamp(rainChanceMax, 0, 100) * 0.5;
  score -= clamp(precipitationSum, 0, 60) * 7;
  if (isThunderCode(weatherCode)) score -= 15;
  else if (kind === 'rain') score -= 20;
  else if (kind === 'drizzle') score -= 10;
  return toScore(score);
}

const WIND_CURRENT: readonly Point[] = [
  [0, 100],
  [10, 100],
  [16, 92],
  [22, 80],
  [30, 62],
  [40, 40],
  [55, 15],
  [70, 0],
];

const WIND_DAILY: readonly Point[] = [
  [0, 100],
  [12, 100],
  [20, 86],
  [30, 62],
  [40, 38],
  [55, 14],
  [75, 0],
];

export function scoreWind(speedKmh: number, gustKmh = 0, mode: 'current' | 'daily' = 'current'): number {
  let score = interpolate(speedKmh, mode === 'daily' ? WIND_DAILY : WIND_CURRENT);
  if (mode === 'current' && gustKmh > 32) {
    score -= Math.min(22, (gustKmh - 32) * 0.45);
  }
  return toScore(score);
}

const UV_POINTS: readonly Point[] = [
  [0, 100],
  [2, 100],
  [3, 92],
  [5, 82],
  [6, 72],
  [8, 52],
  [10, 35],
  [11, 24],
  [13, 10],
  [16, 0],
];

export function scoreUv(uvIndex: number): number {
  return toScore(interpolate(Math.max(0, uvIndex), UV_POINTS));
}

const AQI_POINTS: readonly Point[] = [
  [0, 100],
  [25, 100],
  [50, 92],
  [75, 78],
  [100, 62],
  [125, 46],
  [150, 32],
  [175, 21],
  [200, 13],
  [250, 6],
  [300, 0],
];

const VISIBILITY_POINTS: readonly Point[] = [
  [0, 10],
  [1, 20],
  [3, 40],
  [6, 60],
  [10, 80],
  [16, 90],
  [24, 95],
];

/**
 * Air quality is preferred. When AQI is unavailable we fall back to
 * visibility, which is a reasonable proxy for how clear the air feels.
 */
export function scoreAir(usAqi: number | null | undefined, visibilityKm: number | null | undefined): number {
  if (usAqi != null && Number.isFinite(usAqi)) {
    return toScore(interpolate(usAqi, AQI_POINTS));
  }
  if (visibilityKm != null && Number.isFinite(visibilityKm)) {
    return toScore(interpolate(visibilityKm, VISIBILITY_POINTS));
  }
  return 80;
}

export interface ScoredSky {
  factors: ScoreFactors;
  score: number;
  band: BandKey;
  caps: ScoreCap[];
}

function weightedTotal(factors: ScoreFactors): number {
  return FACTOR_META.reduce((total, meta) => total + factors[meta.key] * meta.weight, 0);
}

function finalize(factors: ScoreFactors, caps: ScoreCap[]): ScoredSky {
  let score = Math.round(weightedTotal(factors));
  for (const cap of caps) {
    score = Math.min(score, CAP_CEILING[cap]);
  }
  score = clamp(score, 0, 100);
  return { factors, score, band: bandFor(score), caps };
}

export interface CurrentScoreInput {
  apparentTemperature: number;
  windSpeedKmh: number;
  windGustKmh: number;
  uvIndex: number;
  rainChanceNext6h: number;
  precipitationNow: number;
  weatherCode: number;
  usAqi: number | null;
  visibilityKm: number | null;
}

export function scoreCurrentSky(input: CurrentScoreInput): ScoredSky {
  const factors: ScoreFactors = {
    comfort: scoreComfort(input.apparentTemperature, 'current'),
    rain: scoreRainCurrent(input.rainChanceNext6h, input.precipitationNow, input.weatherCode),
    wind: scoreWind(input.windSpeedKmh, input.windGustKmh, 'current'),
    uv: scoreUv(input.uvIndex),
    air: scoreAir(input.usAqi, input.visibilityKm),
  };

  const caps: ScoreCap[] = [];
  if (isThunderCode(input.weatherCode)) caps.push('thunder');
  if (factors.rain <= 25) caps.push('heavy-rain');
  if (factors.comfort <= 20) caps.push('extreme-temp');
  if (input.usAqi != null && Number.isFinite(input.usAqi)) {
    if (input.usAqi >= 200) caps.push('very-unhealthy-air');
    else if (input.usAqi >= 150) caps.push('unhealthy-air');
  }

  return finalize(factors, caps);
}

export interface DailyScoreInput {
  apparentMax: number;
  rainChanceMax: number;
  precipitationSum: number;
  weatherCode: number;
  windMaxKmh: number;
  uvIndexMax: number;
  usAqi: number | null;
}

export function scoreDailySky(input: DailyScoreInput): ScoredSky {
  const factors: ScoreFactors = {
    comfort: scoreComfort(input.apparentMax, 'daily'),
    rain: scoreRainDaily(input.rainChanceMax, input.precipitationSum, input.weatherCode),
    wind: scoreWind(input.windMaxKmh, 0, 'daily'),
    uv: scoreUv(input.uvIndexMax),
    air: scoreAir(input.usAqi, null),
  };

  const caps: ScoreCap[] = [];
  if (isThunderCode(input.weatherCode)) caps.push('thunder');
  if (factors.rain <= 25) caps.push('heavy-rain');
  if (factors.comfort <= 20) caps.push('extreme-temp');
  if (input.usAqi != null && Number.isFinite(input.usAqi)) {
    if (input.usAqi >= 200) caps.push('very-unhealthy-air');
    else if (input.usAqi >= 150) caps.push('unhealthy-air');
  }

  return finalize(factors, caps);
}
