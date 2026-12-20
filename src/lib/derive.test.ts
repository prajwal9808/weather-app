import { describe, expect, it } from 'vitest';
import type { OpenMeteoHourly, WeatherBundle } from '../types';
import {
  buildDailyOutlook,
  buildHourlyPoints,
  buildSkyReport,
  buildSunInfo,
  findCurrentHourIndex,
} from './derive';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function makeHours(count = 48): string[] {
  const times: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const day = 20 + Math.floor(i / 24);
    times.push(`2026-12-${day}T${pad(i % 24)}:00`);
  }
  return times;
}

function makeBundle(overrides: Partial<WeatherBundle['current']> = {}): WeatherBundle {
  const time = makeHours();
  const hourly: OpenMeteoHourly = {
    time,
    temperature_2m: time.map(() => 24),
    relative_humidity_2m: time.map(() => 55),
    apparent_temperature: time.map(() => 24),
    precipitation_probability: time.map((t) => {
      const hour = Number(t.slice(11, 13));
      return hour >= 17 && hour <= 23 ? 20 : 5;
    }),
    precipitation: time.map(() => 0),
    weather_code: time.map(() => 1),
    cloud_cover: time.map(() => 15),
    visibility: time.map(() => 20000),
    wind_speed_10m: time.map(() => 10),
    uv_index: time.map((t) => {
      const hour = Number(t.slice(11, 13));
      return hour >= 12 && hour <= 15 ? 6 : 0;
    }),
    is_day: time.map((t) => {
      const hour = Number(t.slice(11, 13));
      return hour >= 6 && hour <= 18 ? 1 : 0;
    }),
  };

  return {
    place: {
      id: 'mumbai',
      name: 'Mumbai',
      admin1: 'Maharashtra',
      country: 'India',
      countryCode: 'IN',
      latitude: 19.076,
      longitude: 72.8777,
      timezone: 'Asia/Kolkata',
    },
    fetchedAt: 1_797_000_000_000,
    timezone: 'Asia/Kolkata',
    timezoneAbbreviation: 'IST',
    utcOffsetSeconds: 19800,
    current: {
      time: '2026-12-20T15:00',
      temperature_2m: 25,
      relative_humidity_2m: 55,
      apparent_temperature: 24,
      is_day: 1,
      precipitation: 0,
      weather_code: 1,
      cloud_cover: 10,
      uv_index: 6,
      wind_speed_10m: 10,
      wind_direction_10m: 270,
      wind_gusts_10m: 15,
      ...overrides,
    },
    hourly,
    daily: {
      time: ['2026-12-20', '2026-12-21', '2026-12-22'],
      weather_code: [1, 3, 61],
      temperature_2m_max: [27, 26, 23],
      temperature_2m_min: [18, 17, 19],
      apparent_temperature_max: [26, 25, 22],
      apparent_temperature_min: [17, 16, 18],
      sunrise: ['2026-12-20T06:30', '2026-12-21T06:31', '2026-12-22T06:32'],
      sunset: ['2026-12-20T18:00', '2026-12-21T18:00', '2026-12-22T18:01'],
      daylight_duration: [41400, 41340, 41340],
      uv_index_max: [7, 5, 3],
      precipitation_sum: [0, 0, 12],
      precipitation_probability_max: [20, 60, 90],
      wind_speed_10m_max: [12, 15, 30],
    },
    air: { usAqi: 40, pm25: 12 },
  };
}

describe('findCurrentHourIndex', () => {
  it('matches the current hour slot', () => {
    const bundle = makeBundle();
    expect(findCurrentHourIndex(bundle.hourly, '2026-12-20T15:00')).toBe(15);
    expect(findCurrentHourIndex(bundle.hourly, '2026-12-20T15:45')).toBe(15);
  });

  it('falls back to the first hour when no slot matches', () => {
    const bundle = makeBundle();
    expect(findCurrentHourIndex(bundle.hourly, '2030-01-01T00:00')).toBe(0);
  });
});

describe('buildSkyReport', () => {
  it('builds the full report for a mild, clear day', () => {
    const report = buildSkyReport(makeBundle());
    expect(report.score).toBe(92);
    expect(report.band).toBe('excellent');
    expect(report.bandLabel).toBe('Excellent');
    expect(report.verdict).toBe('The sky is on your side.');
    expect(report.caps).toEqual([]);
    expect(report.currentHourIndex).toBe(15);
    expect(report.currentHourLabel).toBe('3 PM');
    expect(report.uvNow).toBe(6);
    expect(report.uvMaxToday).toBe(7);
    expect(report.rainChanceNext6h).toBe(20);
    expect(report.eveningRainChance).toBe(20);
    expect(report.visibilityKm).toBe(20);
    expect(report.factors.map((factor) => factor.key)).toEqual(['comfort', 'rain', 'wind', 'uv', 'air']);
    expect(report.factors.map((factor) => factor.score)).toEqual([100, 89, 100, 72, 95]);
    expect(report.activities.map((activity) => activity.id)).toEqual(['outdoor', 'commute', 'workout', 'evening']);
    expect(report.activities.every((activity) => activity.status === 'perfect')).toBe(true);
    expect(report.bestFor).toEqual(['Outdoor plans', 'Commute', 'Run or cycle', 'Evening out']);
    expect(report.summary).toContain('UV is high right now');
  });

  it('caps the score and downgrades outdoor plans during thunderstorms', () => {
    const report = buildSkyReport(makeBundle({ weather_code: 95 }));
    expect(report.caps).toContain('thunder');
    expect(report.score).toBe(45);
    expect(report.band).toBe('poor');
    expect(report.verdict).toBe('Keep plans light and flexible.');
    const byId = Object.fromEntries(report.activities.map((activity) => [activity.id, activity]));
    expect(byId.outdoor.status).toBe('avoid');
    expect(byId.outdoor.reason).toContain('Thunder');
    expect(byId.commute.status).toBe('caution');
    expect(byId.workout.status).toBe('caution');
    expect(byId.evening.status).toBe('caution');
    expect(report.bestFor).toEqual([]);
    expect(report.summary).toContain('Thunderstorms');
  });

  it('caps the score and flags indoor plans in heavy rain', () => {
    const bundle = makeBundle({ weather_code: 65, precipitation: 5 });
    bundle.hourly.precipitation_probability = bundle.hourly.precipitation_probability.map((chance, index) =>
      index >= 15 && index <= 20 ? 80 : chance,
    );
    const report = buildSkyReport(bundle);
    expect(report.rainChanceNext6h).toBe(80);
    expect(report.caps).toEqual(expect.arrayContaining(['heavy-rain']));
    expect(report.score).toBeLessThanOrEqual(45);
    expect(['poor', 'unfavourable']).toContain(report.band);
    const outdoor = report.activities.find((activity) => activity.id === 'outdoor');
    expect(outdoor?.status).toBe('caution');
    expect(outdoor?.reason).toContain('Showers');
    expect(report.summary).toContain('raining now');
  });

  it('protects sensitive users when air quality is unhealthy', () => {
    const bundle = makeBundle();
    bundle.air = { usAqi: 160, pm25: 70 };
    const report = buildSkyReport(bundle);
    expect(report.caps).toEqual(['unhealthy-air']);
    expect(report.score).toBe(69);
    expect(report.band).toBe('fair');
    const byId = Object.fromEntries(report.activities.map((activity) => [activity.id, activity]));
    expect(byId.outdoor.status).toBe('caution');
    expect(byId.workout.status).toBe('caution');
    expect(report.summary).toContain('Air quality is unhealthy');
  });

  it('falls back to visibility when AQI is missing', () => {
    const bundle = makeBundle();
    bundle.air = { usAqi: null, pm25: null };
    const report = buildSkyReport(bundle);
    expect(report.factors.find((factor) => factor.key === 'air')?.score).toBe(93);
    expect(report.caps).toEqual([]);
  });
});

describe('buildDailyOutlook', () => {
  it('scores each day and marks today', () => {
    const outlook = buildDailyOutlook(makeBundle());
    expect(outlook).toHaveLength(3);
    expect(outlook.map((day) => day.isToday)).toEqual([true, false, false]);
    expect(outlook.map((day) => day.date)).toEqual(['2026-12-20', '2026-12-21', '2026-12-22']);
    expect(outlook[0]).toMatchObject({
      high: 27,
      low: 18,
      weatherCode: 1,
      weatherLabel: 'Mainly clear',
      rainChance: 20,
      uvMax: 7,
      sunrise: '2026-12-20T06:30',
      sunset: '2026-12-20T18:00',
      score: 91,
      band: 'excellent',
    });
    expect(outlook[1].score).toBeGreaterThan(60);
    expect(outlook[1].score).toBeLessThan(outlook[0].score);
    expect(outlook[2]).toMatchObject({ score: 45, band: 'poor', rainChance: 90 });
  });

  it('tolerates sparse daily arrays', () => {
    const bundle = makeBundle();
    bundle.daily = {
      ...bundle.daily,
      time: ['2026-12-20'],
      weather_code: [],
      temperature_2m_max: [],
      temperature_2m_min: [],
      apparent_temperature_max: [],
      apparent_temperature_min: [],
      sunrise: [],
      sunset: [],
      daylight_duration: [],
      uv_index_max: [],
      precipitation_sum: [],
      precipitation_probability_max: [],
      wind_speed_10m_max: [],
    };
    const outlook = buildDailyOutlook(bundle);
    expect(outlook).toHaveLength(1);
    expect(outlook[0]).toMatchObject({ high: 0, low: 0, weatherCode: 0, sunrise: '', sunset: '', uvMax: 0 });
    expect(outlook[0].score).toBeGreaterThanOrEqual(0);
    expect(outlook[0].score).toBeLessThanOrEqual(100);
  });
});

describe('buildHourlyPoints', () => {
  it('starts at the current hour and stops at the end of the data', () => {
    const bundle = makeBundle();
    const points = buildHourlyPoints(bundle, 15, 24);
    expect(points).toHaveLength(24);
    expect(points[0]).toMatchObject({
      index: 15,
      time: '2026-12-20T15:00',
      label: 'Now',
      temperature: 24,
      weatherCode: 1,
      isDay: true,
      rainChance: 5,
      isNow: true,
    });
    expect(points[1]).toMatchObject({ index: 16, label: '4 PM', isNow: false });
    expect(points[3]).toMatchObject({ index: 18, label: '6 PM', isDay: true });
    expect(points[4]).toMatchObject({ index: 19, label: '7 PM', isDay: false });
    expect(points[23].index).toBe(38);

    const tail = buildHourlyPoints(bundle, 44, 24);
    expect(tail).toHaveLength(4);
    expect(tail.map((point) => point.index)).toEqual([44, 45, 46, 47]);
  });

  it('returns an empty list when starting past the data', () => {
    const bundle = makeBundle();
    expect(buildHourlyPoints(bundle, 99)).toEqual([]);
  });
});

describe('buildSunInfo', () => {
  it('tracks progress through the daylight window', () => {
    const info = buildSunInfo(makeBundle());
    expect(info).toMatchObject({
      sunriseLabel: '6:30 AM',
      sunsetLabel: '6:00 PM',
      daylightLabel: '11h 30m',
      state: 'day',
      uvMax: 7,
    });
    expect(info.progress).toBeCloseTo(510 / 690, 6);
  });

  it('reports before sunrise and after sunset without progress', () => {
    const before = buildSunInfo(makeBundle({ time: '2026-12-20T05:00' }));
    expect(before.state).toBe('before');
    expect(before.progress).toBeNull();

    const after = buildSunInfo(makeBundle({ time: '2026-12-20T19:00' }));
    expect(after.state).toBe('after');
    expect(after.progress).toBeNull();
  });

  it('handles missing sunrise and sunset gracefully', () => {
    const bundle = makeBundle();
    bundle.daily.sunrise = [];
    bundle.daily.sunset = [];
    const info = buildSunInfo(bundle);
    expect(info).toMatchObject({ sunriseLabel: '—', sunsetLabel: '—', progress: null, state: 'day' });
  });
});
