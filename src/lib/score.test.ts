import { describe, expect, it } from 'vitest';
import {
  FACTOR_META,
  SCORE_BANDS,
  bandFor,
  bandInfo,
  scoreAir,
  scoreComfort,
  scoreCurrentSky,
  scoreDailySky,
  scoreRainCurrent,
  scoreRainDaily,
  scoreUv,
  scoreWind,
  type CurrentScoreInput,
} from './score';

const idealCurrent: CurrentScoreInput = {
  apparentTemperature: 23,
  windSpeedKmh: 8,
  windGustKmh: 12,
  uvIndex: 1,
  rainChanceNext6h: 5,
  precipitationNow: 0,
  weatherCode: 0,
  usAqi: 20,
  visibilityKm: 20,
};

describe('score bands', () => {
  it('uses weights that add up to 100%', () => {
    const total = FACTOR_META.reduce((sum, meta) => sum + meta.weight, 0);
    expect(total).toBeCloseTo(1, 10);
    expect(FACTOR_META.map((meta) => meta.key)).toEqual(['comfort', 'rain', 'wind', 'uv', 'air']);
  });

  it('covers 0–100 without gaps or overlaps', () => {
    const covered = SCORE_BANDS.flatMap((band) => Array.from({ length: band.max - band.min + 1 }, (_, i) => band.min + i));
    expect(covered.sort((a, b) => a - b)).toEqual(Array.from({ length: 101 }, (_, i) => i));
  });

  it.each([
    [100, 'excellent'],
    [85, 'excellent'],
    [84, 'good'],
    [70, 'good'],
    [69, 'fair'],
    [50, 'fair'],
    [49, 'poor'],
    [30, 'poor'],
    [29, 'unfavourable'],
    [0, 'unfavourable'],
  ] as const)('maps %i to %s', (score, band) => {
    expect(bandFor(score)).toBe(band);
  });

  it('rounds and clamps out-of-range scores', () => {
    expect(bandFor(84.6)).toBe('excellent');
    expect(bandFor(-20)).toBe('unfavourable');
    expect(bandFor(250)).toBe('excellent');
  });

  it('returns band metadata', () => {
    expect(bandInfo('good').label).toBe('Good');
    expect(bandInfo('unfavourable').min).toBe(0);
  });
});

describe('factor scorers', () => {
  it('peaks comfort at 21–27°C and bottoms out at the extremes', () => {
    expect(scoreComfort(21)).toBe(100);
    expect(scoreComfort(24)).toBe(100);
    expect(scoreComfort(27)).toBe(100);
    expect(scoreComfort(30)).toBe(88);
    expect(scoreComfort(43)).toBe(5);
    expect(scoreComfort(48)).toBe(0);
    expect(scoreComfort(-40)).toBe(5);
    expect(scoreComfort(12)).toBeLessThan(scoreComfort(20));
  });

  it('uses a more forgiving curve for daily comfort', () => {
    expect(scoreComfort(23, 'daily')).toBe(100);
    expect(scoreComfort(30, 'daily')).toBeGreaterThan(scoreComfort(30, 'current'));
    expect(scoreComfort(42, 'daily')).toBeGreaterThan(scoreComfort(42, 'current'));
    expect(scoreComfort(8, 'daily')).toBeLessThan(scoreComfort(8, 'current'));
  });

  it('penalises rain chance, intensity and the current weather code', () => {
    expect(scoreRainCurrent(0, 0, 0)).toBe(100);
    expect(scoreRainCurrent(20, 0, 1)).toBe(89);
    expect(scoreRainCurrent(0, 0, 95)).toBe(68);
    expect(scoreRainCurrent(50, 2, 63)).toBe(0);
    expect(scoreRainCurrent(100, 10, 0)).toBe(0);
    expect(scoreRainDaily(10, 0, 0)).toBe(95);
    expect(scoreRainDaily(20, 0, 1)).toBe(90);
    expect(scoreRainDaily(90, 12, 61)).toBe(0);
  });

  it('drops wind scores with speed and gusts', () => {
    expect(scoreWind(0)).toBe(100);
    expect(scoreWind(10, 20)).toBe(100);
    expect(scoreWind(30)).toBe(62);
    expect(scoreWind(30, 52)).toBe(53);
    expect(scoreWind(30, 52, 'daily')).toBe(62);
    expect(scoreWind(70)).toBe(0);
    expect(scoreWind(30, 200)).toBe(40);
  });

  it('scores UV from low to extreme', () => {
    expect(scoreUv(0)).toBe(100);
    expect(scoreUv(2)).toBe(100);
    expect(scoreUv(3)).toBe(92);
    expect(scoreUv(6)).toBe(72);
    expect(scoreUv(11)).toBe(24);
    expect(scoreUv(16)).toBe(0);
    expect(scoreUv(-3)).toBe(100);
  });

  it('prefers AQI and falls back to visibility, then a neutral default', () => {
    expect(scoreAir(25, 5)).toBe(100);
    expect(scoreAir(100, 5)).toBe(62);
    expect(scoreAir(300, 5)).toBe(0);
    expect(scoreAir(null, 10)).toBe(80);
    expect(scoreAir(Number.NaN, 16)).toBe(90);
    expect(scoreAir(null, null)).toBe(80);
    expect(scoreAir(undefined, undefined)).toBe(80);
  });
});

describe('scoreCurrentSky', () => {
  it('gives a near-perfect score on a mild, clear day', () => {
    const result = scoreCurrentSky(idealCurrent);
    expect(result.factors).toEqual({ comfort: 100, rain: 97, wind: 100, uv: 100, air: 100 });
    expect(result.score).toBe(99);
    expect(result.band).toBe('excellent');
    expect(result.caps).toEqual([]);
  });

  it('caps the score during thunderstorms', () => {
    const result = scoreCurrentSky({ ...idealCurrent, weatherCode: 95 });
    expect(result.factors.rain).toBe(65);
    expect(result.score).toBe(45);
    expect(result.band).toBe('poor');
    expect(result.caps).toContain('thunder');
  });

  it('caps the score for heavy rain', () => {
    const result = scoreCurrentSky({ ...idealCurrent, weatherCode: 65, precipitationNow: 5, rainChanceNext6h: 80 });
    expect(result.factors.rain).toBe(0);
    expect(result.score).toBe(45);
    expect(result.caps).toContain('heavy-rain');
    expect(result.band).toBe('poor');
  });

  it('caps the score for extreme temperatures', () => {
    const result = scoreCurrentSky({ ...idealCurrent, apparentTemperature: 45 });
    expect(result.factors.comfort).toBe(3);
    expect(result.caps).toContain('extreme-temp');
    expect(result.score).toBeLessThanOrEqual(45);
  });

  it('caps the score when air quality is unhealthy or worse', () => {
    const unhealthy = scoreCurrentSky({ ...idealCurrent, usAqi: 160 });
    expect(unhealthy.factors.air).toBe(28);
    expect(unhealthy.caps).toEqual(['unhealthy-air']);
    expect(unhealthy.score).toBe(69);
    expect(unhealthy.band).toBe('fair');

    const veryUnhealthy = scoreCurrentSky({ ...idealCurrent, usAqi: 250 });
    expect(veryUnhealthy.factors.air).toBe(6);
    expect(veryUnhealthy.caps).toEqual(['very-unhealthy-air']);
    expect(veryUnhealthy.score).toBe(35);
    expect(veryUnhealthy.band).toBe('poor');
  });

  it('tolerates missing AQI using visibility', () => {
    const result = scoreCurrentSky({ ...idealCurrent, usAqi: null, visibilityKm: 10 });
    expect(result.factors.air).toBe(80);
    expect(result.caps).toEqual([]);
  });
});

describe('scoreDailySky', () => {
  it('scores a pleasant day from daytime highs', () => {
    const result = scoreDailySky({
      apparentMax: 25,
      rainChanceMax: 10,
      precipitationSum: 0,
      weatherCode: 1,
      windMaxKmh: 10,
      uvIndexMax: 5,
      usAqi: 20,
    });
    expect(result.factors).toEqual({ comfort: 100, rain: 95, wind: 100, uv: 82, air: 100 });
    expect(result.score).toBe(96);
    expect(result.band).toBe('excellent');
  });

  it('applies the same caps as the current score', () => {
    const result = scoreDailySky({
      apparentMax: 23,
      rainChanceMax: 90,
      precipitationSum: 12,
      weatherCode: 61,
      windMaxKmh: 30,
      uvIndexMax: 3,
      usAqi: 40,
    });
    expect(result.factors.rain).toBe(0);
    expect(result.caps).toEqual(['heavy-rain']);
    expect(result.score).toBe(45);
    expect(result.band).toBe('poor');
  });
});
