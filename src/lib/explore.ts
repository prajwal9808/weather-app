import type { WeatherBundle } from '../types';
import { findPopularById } from './cities';
import { buildSkyReport, type SkyReport } from './derive';

export interface ExploreCity {
  bundle: WeatherBundle;
  report: SkyReport;
  high: number;
  low: number;
  region: 'india' | 'world';
}

export function buildExploreCity(bundle: WeatherBundle): ExploreCity {
  const high = bundle.daily.temperature_2m_max[0] ?? bundle.current.temperature_2m;
  const low = bundle.daily.temperature_2m_min[0] ?? bundle.current.temperature_2m;
  return {
    bundle,
    report: buildSkyReport(bundle),
    high,
    low,
    region: findPopularById(bundle.place.id)?.region ?? 'world',
  };
}
