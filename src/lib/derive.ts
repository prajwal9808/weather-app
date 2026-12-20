import type { OpenMeteoHourly, WeatherBundle } from '../types';
import { clamp, formatDaylight, formatHour, getLocalMinutes } from './format';
import {
  FACTOR_META,
  bandInfo,
  scoreCurrentSky,
  scoreDailySky,
  type BandKey,
  type FactorKey,
  type ScoreCap,
  type ScoreFactors,
} from './score';
import {
  getWeatherInfo,
  isThunderCode,
  isWetKind,
  type WeatherInfo,
} from './weather';

export type ActivityId = 'outdoor' | 'commute' | 'workout' | 'evening';
export type ActivityStatus = 'perfect' | 'good' | 'caution' | 'avoid';

export interface ActivityInsight {
  id: ActivityId;
  title: string;
  status: ActivityStatus;
  statusLabel: string;
  reason: string;
}

export interface FactorRow {
  key: FactorKey;
  label: string;
  weight: number;
  score: number;
  description: string;
}

export interface SkyReport {
  score: number;
  band: BandKey;
  bandLabel: string;
  blurb: string;
  verdict: string;
  summary: string;
  factors: FactorRow[];
  factorScores: ScoreFactors;
  activities: ActivityInsight[];
  weather: WeatherInfo;
  caps: ScoreCap[];
  currentHourIndex: number;
  currentHourLabel: string;
  rainChanceNext6h: number;
  uvNow: number;
  uvMaxToday: number;
  visibilityKm: number | null;
  eveningRainChance: number;
  bestFor: string[];
}

function finite(value: number | null | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function findCurrentHourIndex(hourly: OpenMeteoHourly, currentTime: string): number {
  const key = currentTime.slice(0, 13);
  const found = hourly.time.findIndex((time) => time.slice(0, 13) === key);
  return found >= 0 ? found : 0;
}

function maxRange(values: number[], start: number, endExclusive: number): number {
  let highest = 0;
  for (let i = start; i < Math.min(endExclusive, values.length); i += 1) {
    const value = values[i];
    if (typeof value === 'number' && Number.isFinite(value) && value > highest) {
      highest = value;
    }
  }
  return highest;
}

function computeEveningRainChance(hourly: OpenMeteoHourly, currentIndex: number, currentTime: string): number {
  const today = currentTime.slice(0, 10);
  const indices: number[] = [];
  for (let i = currentIndex; i < hourly.time.length; i += 1) {
    const time = hourly.time[i];
    if (time.slice(0, 10) !== today) break;
    const hour = Number(time.slice(11, 13));
    if (hour >= 17 && hour <= 23) indices.push(i);
  }
  if (indices.length === 0) {
    return maxRange(hourly.precipitation_probability, currentIndex, currentIndex + 5);
  }
  return indices.reduce((highest, i) => {
    const value = hourly.precipitation_probability[i];
    return typeof value === 'number' && Number.isFinite(value) ? Math.max(highest, value) : highest;
  }, 0);
}

const VERDICTS: Record<BandKey, string> = {
  excellent: 'The sky is on your side.',
  good: 'A solid day to get out.',
  fair: 'Workable, with a little planning.',
  poor: 'Keep plans light and flexible.',
  unfavourable: 'A stay-in kind of day.',
};

interface DescribeInput {
  info: WeatherInfo;
  weatherCode: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  uvNow: number;
  uvMax: number;
  rainChanceNext6h: number;
  precipitationNow: number;
  usAqi: number | null;
  band: BandKey;
  factors: ScoreFactors;
}

function describeConditions(input: DescribeInput): { verdict: string; summary: string } {
  const { info, weatherCode, feelsLike, humidity, windSpeed, uvNow, uvMax, rainChanceNext6h, precipitationNow, usAqi } = input;
  const flags: string[] = [];

  if (isThunderCode(weatherCode)) {
    flags.push('Thunderstorms are in the area — keep an eye on the sky.');
  } else if (info.kind === 'rain' || precipitationNow >= 0.4) {
    flags.push('It’s raining now — an umbrella is non-negotiable.');
  } else if (info.kind === 'drizzle') {
    flags.push('A light drizzle is falling — a hood or umbrella will do.');
  } else if (rainChanceNext6h >= 55) {
    flags.push('Showers are likely in the next few hours — carry an umbrella.');
  } else if (rainChanceNext6h >= 32) {
    flags.push('A passing shower is possible later — keep an umbrella close.');
  }

  if (usAqi != null && Number.isFinite(usAqi)) {
    if (usAqi >= 200) flags.push('Air quality is very unhealthy — stay indoors if you can.');
    else if (usAqi >= 150) flags.push('Air quality is unhealthy — limit time outdoors and mask up.');
    else if (usAqi >= 100) flags.push('Air is a little rough for sensitive lungs — take it easy outdoors.');
    else if (usAqi >= 75) flags.push('Air quality is moderate — sensitive lungs may notice it.');
  }

  if (feelsLike >= 40) flags.push('Extreme heat — hydrate often and avoid the midday sun.');
  else if (feelsLike >= 35) flags.push('It’s hot out — carry water and stay in the shade where you can.');
  else if (feelsLike <= 2) flags.push('It’s freezing out — layer up and cover up.');
  else if (feelsLike <= 10) flags.push('It’s chilly out — a proper jacket will make the difference.');

  if (uvNow >= 8) flags.push('UV is very high right now — sunscreen and shade are must-haves.');
  else if (uvNow >= 6) flags.push('UV is high right now — sunscreen and shade are must-haves.');
  else if (uvMax >= 8) flags.push('The midday sun is strong — sunscreen is a good idea.');

  if (windSpeed >= 35) flags.push('It’s blustery out — hold onto loose items.');

  let summary: string;
  if (flags.length > 0) {
    const first = flags[0];
    const second = flags[1];
    summary = second && first.length + second.length <= 150 ? `${first} ${second}` : first;
  } else if (feelsLike >= 20 && feelsLike <= 28) {
    summary =
      humidity >= 75
        ? 'Warm and a little humid, but nothing a light breeze won’t fix.'
        : 'Dry, mild and comfortable — an easy day to make plans.';
  } else if (feelsLike > 28 && feelsLike < 35) {
    summary = 'Warm and sunny — a good day to be out, as long as you hydrate.';
  } else if (feelsLike >= 12 && feelsLike < 20) {
    summary = 'Cool, crisp and calm — a light layer is all you’ll need.';
  } else if (feelsLike < 12) {
    summary = 'Crisp and cold — layer up and enjoy the clear air.';
  } else {
    summary = 'Hot and bright — plan around the midday sun and keep water close.';
  }

  return { verdict: VERDICTS[input.band], summary };
}

const ACTIVITY_RANK: Record<ActivityStatus, number> = { avoid: 0, caution: 1, good: 2, perfect: 3 };
const ACTIVITY_LABEL: Record<ActivityStatus, string> = {
  perfect: 'Perfect',
  good: 'Good to go',
  caution: 'Plan ahead',
  avoid: 'Not ideal',
};

function statusFor(score: number, perfect = 80, good = 62, caution = 45): ActivityStatus {
  if (score >= perfect) return 'perfect';
  if (score >= good) return 'good';
  if (score >= caution) return 'caution';
  return 'avoid';
}

function capStatus(status: ActivityStatus, max: ActivityStatus): ActivityStatus {
  return ACTIVITY_RANK[status] > ACTIVITY_RANK[max] ? max : status;
}

function capForAirQuality(status: ActivityStatus, usAqi: number | null, factors: ScoreFactors): ActivityStatus {
  if (usAqi != null && Number.isFinite(usAqi) && usAqi >= 150) return capStatus(status, 'caution');
  if (factors.air < 70) return capStatus(status, 'good');
  return status;
}

interface ActivityInput {
  info: WeatherInfo;
  weatherCode: number;
  feelsLike: number;
  windSpeed: number;
  uvNow: number;
  uvMax: number;
  rainChanceNext6h: number;
  eveningRainChance: number;
  usAqi: number | null;
  factors: ScoreFactors;
}

function buildOutdoor(input: ActivityInput): ActivityInsight {
  const { factors, info, weatherCode, feelsLike, uvNow, uvMax, rainChanceNext6h, usAqi } = input;
  const { comfort, rain, air, wind, uv } = factors;
  const base = Math.round(0.4 * comfort + 0.25 * rain + 0.15 * air + 0.1 * wind + 0.1 * uv);
  let status = statusFor(base, 80, 62, 45);

  if (isThunderCode(weatherCode)) status = capStatus(status, 'avoid');
  else if (rainChanceNext6h >= 68 || (isWetKind(info.kind) && rain <= 35)) status = capStatus(status, 'caution');
  else if (rainChanceNext6h >= 40 || rain < 78) status = capStatus(status, 'good');
  status = capForAirQuality(status, usAqi, factors);

  let reason: string;
  if (status === 'perfect') {
    reason =
      feelsLike >= 18 && feelsLike <= 28
        ? 'Mild, dry and easy — a beautiful window for a walk or lunch outside.'
        : 'A brilliant window to get outside and make the most of the day.';
  } else if (status === 'good') {
    if (rainChanceNext6h >= 32 || rain < 82 || isWetKind(info.kind)) {
      reason = 'Mostly pleasant, but keep an umbrella close — a shower could pass by.';
    } else if (usAqi != null && usAqi >= 100) {
      reason = 'Lovely out, though sensitive lungs may want to take it easy.';
    } else if (feelsLike >= 29) {
      reason = 'Warm out — go early or stick to the shade.';
    } else if (feelsLike <= 13) {
      reason = 'Crisp out — a light layer will keep you comfortable.';
    } else if (uvNow >= 6 || uvMax >= 9) {
      reason = 'Bright and sunny — sunscreen and shade are must-haves.';
    } else {
      reason = 'A dependable window to get outside and make the most of it.';
    }
  } else if (status === 'caution') {
    if (isWetKind(info.kind) || rainChanceNext6h >= 48) {
      reason = 'Showers are in the mix — short outings with a rain check work best.';
    } else if (usAqi != null && usAqi >= 100) {
      reason = 'Air is rough for sensitive groups — keep outdoor time short and easy.';
    } else if (feelsLike >= 33) {
      reason = 'It’s a scorcher — keep outdoor time short and hydrate often.';
    } else if (feelsLike <= 9) {
      reason = 'It’s cold out — bundle up and keep outings brief.';
    } else if (wind < 60) {
      reason = 'It’s blustery — skip open spaces or keep it short.';
    } else {
      reason = 'Conditions are a little mixed — keep plans short and flexible.';
    }
  } else if (isThunderCode(weatherCode)) {
    reason = 'Thunder is in the area — keep plans indoors and wait it out.';
  } else if (rainChanceNext6h >= 60 || isWetKind(info.kind) || rain <= 25) {
    reason = 'Rain is likely to get in the way — make it an indoor day.';
  } else if (usAqi != null && usAqi >= 150) {
    reason = 'Air quality is unhealthy — keep outdoor time to a minimum.';
  } else if (feelsLike >= 36) {
    reason = 'The heat is oppressive — stay cool and hydrated indoors.';
  } else if (feelsLike <= 2) {
    reason = 'It’s freezing out — best to stay warm indoors.';
  } else {
    reason = 'Conditions are uncomfortable for outdoor plans today.';
  }

  return { id: 'outdoor', title: 'Outdoor plans', status, statusLabel: ACTIVITY_LABEL[status], reason };
}

function buildCommute(input: ActivityInput): ActivityInsight {
  const { factors, info, weatherCode, feelsLike, rainChanceNext6h, usAqi } = input;
  const { comfort, rain, air, wind, uv } = factors;
  const base = Math.round(0.32 * rain + 0.26 * comfort + 0.18 * wind + 0.14 * air + 0.1 * uv);
  let status = statusFor(base, 82, 64, 45);

  if (isThunderCode(weatherCode)) status = capStatus(status, 'caution');
  else if (rainChanceNext6h >= 65 || (isWetKind(info.kind) && rain <= 35)) status = capStatus(status, 'caution');
  else if (rainChanceNext6h >= 40 || rain < 78) status = capStatus(status, 'good');
  status = capForAirQuality(status, usAqi, factors);

  let reason: string;
  if (status === 'perfect') {
    reason = 'Clear, comfortable and calm — an easy trip from door to door.';
  } else if (status === 'good') {
    if (rainChanceNext6h >= 35 || rain < 82 || isWetKind(info.kind)) {
      reason = 'Dry right now, but showers could slow the way home — carry an umbrella.';
    } else if (usAqi != null && usAqi >= 100) {
      reason = 'An easy commute — sensitive lungs may want a mask.';
    } else if (feelsLike >= 29) {
      reason = 'Warm commute — dress light and carry water.';
    } else if (feelsLike <= 13) {
      reason = 'Crisp commute — a jacket will keep the wait comfortable.';
    } else {
      reason = 'Smooth conditions for the ride or walk to work.';
    }
  } else if (status === 'caution') {
    if (isThunderCode(weatherCode)) {
      reason = 'Thunder could disrupt travel — leave earlier and keep an eye on updates.';
    } else if (rainChanceNext6h >= 48 || isWetKind(info.kind) || rain <= 40) {
      reason = 'Rain may slow things down — leave earlier and carry rain gear.';
    } else if (usAqi != null && usAqi >= 100) {
      reason = 'Poor air today — mask up and prefer a filtered route if you can.';
    } else if (feelsLike >= 33) {
      reason = 'Hot and sticky — stick to shaded or air-conditioned routes.';
    } else if (feelsLike <= 9) {
      reason = 'Chilly start — layer up before you head out.';
    } else {
      reason = 'Blustery out there — hold onto your umbrella and allow extra time.';
    }
  } else if (isThunderCode(weatherCode)) {
    reason = 'Thunderstorms make travel risky — delay your trip if you can.';
  } else if (rain <= 30 || isWetKind(info.kind)) {
    reason = 'Heavy rain is likely to snarl the trip — delay if you can.';
  } else if (usAqi != null && usAqi >= 150) {
    reason = 'Unhealthy air — avoid long waits outdoors and mask up.';
  } else if (feelsLike >= 37) {
    reason = 'Dangerous heat — travel during cooler hours and carry water.';
  } else if (feelsLike <= 2) {
    reason = 'Freezing conditions — bundle up and check for delays.';
  } else {
    reason = 'Travel will be uncomfortable today — delay if you can.';
  }

  return { id: 'commute', title: 'Commute', status, statusLabel: ACTIVITY_LABEL[status], reason };
}

function buildWorkout(input: ActivityInput): ActivityInsight {
  const { factors, info, weatherCode, feelsLike, uvNow, uvMax, rainChanceNext6h, usAqi } = input;
  const { comfort, rain, air, wind, uv } = factors;
  const base = Math.round(0.35 * comfort + 0.25 * rain + 0.15 * air + 0.1 * wind + 0.15 * uv);
  let status = statusFor(base, 80, 62, 45);

  if (isThunderCode(weatherCode)) status = capStatus(status, 'caution');
  else if (rainChanceNext6h >= 65 || (isWetKind(info.kind) && rain <= 35)) status = capStatus(status, 'caution');
  else if (rainChanceNext6h >= 40 || rain < 78) status = capStatus(status, 'good');
  status = capForAirQuality(status, usAqi, factors);

  let reason: string;
  if (status === 'perfect') {
    reason = 'Mild air and gentle wind — a great window for a run or ride.';
  } else if (status === 'good') {
    if (usAqi != null && usAqi >= 100) {
      reason = 'Air is a little thick — keep the effort easy and watch your breathing.';
    } else if (rainChanceNext6h >= 35 || rain < 82 || isWetKind(info.kind)) {
      reason = 'A dry window now — keep an eye on the sky and stay close to home.';
    } else if (feelsLike >= 28) {
      reason = 'Warm one — go easy, hydrate, and don’t push the pace.';
    } else if (feelsLike <= 13) {
      reason = 'Cool and crisp — perfect once you warm up, so layer smartly.';
    } else if (uvNow >= 6 || uvMax >= 9) {
      reason = 'Sun is strong — go early or late, and cover up.';
    } else {
      reason = 'Conditions cooperate — a solid window to get moving.';
    }
  } else if (status === 'caution') {
    if (isThunderCode(weatherCode)) {
      reason = 'Thunder and lightning mean it’s strictly an indoor workout day.';
    } else if (rainChanceNext6h >= 48 || isWetKind(info.kind) || rain <= 40) {
      reason = 'Slick roads and showers — take the session indoors or skip it.';
    } else if (usAqi != null && usAqi >= 100) {
      reason = 'Hard breathing in this air isn’t worth it — move the session indoors.';
    } else if (feelsLike >= 33) {
      reason = 'Too hot for a hard effort — try an indoor session or wait for dusk.';
    } else if (feelsLike <= 9) {
      reason = 'Bitter cold — indoor training is the smarter call today.';
    } else {
      reason = 'Windy enough to make it feel harder — keep it short and sheltered.';
    }
  } else if (isThunderCode(weatherCode)) {
    reason = 'Lightning risk — indoor training only.';
  } else if (usAqi != null && usAqi >= 150) {
    reason = 'Unhealthy air — hard breathing outdoors is a no-go.';
  } else if (rainChanceNext6h >= 60 || isWetKind(info.kind)) {
    reason = 'The sky isn’t cooperating — make it a rest or gym day.';
  } else if (feelsLike >= 36) {
    reason = 'Dangerous heat — skip the outdoor session and cool down indoors.';
  } else if (feelsLike <= 2) {
    reason = 'Freezing conditions — keep the workout indoors and warm up well.';
  } else {
    reason = 'Not a good day for outdoor exertion — train indoors instead.';
  }

  return { id: 'workout', title: 'Run or cycle', status, statusLabel: ACTIVITY_LABEL[status], reason };
}

function buildEvening(input: ActivityInput): ActivityInsight {
  const { factors, info, weatherCode, feelsLike, eveningRainChance, usAqi } = input;
  const { comfort, air, wind } = factors;
  const eveningRain = clamp(Math.round(100 - eveningRainChance * 0.72 - (isWetKind(info.kind) ? 12 : 0)), 0, 100);
  const base = Math.round(0.4 * comfort + 0.35 * eveningRain + 0.15 * wind + 0.1 * air);
  let status = statusFor(base, 80, 62, 45);

  if (isThunderCode(weatherCode)) status = capStatus(status, 'caution');
  else if (eveningRainChance >= 62 || eveningRain < 45) status = capStatus(status, 'caution');
  else if (eveningRainChance >= 35 || eveningRain < 72) status = capStatus(status, 'good');
  status = capForAirQuality(status, usAqi, factors);

  let reason: string;
  if (status === 'perfect') {
    reason = 'Clear and comfy after dark — a lovely night for dinner out or a wander.';
  } else if (status === 'good') {
    if (eveningRainChance >= 30 || eveningRain < 80) {
      reason = 'Showers may pass through later — pick a spot with a covered patio.';
    } else if (usAqi != null && usAqi >= 100) {
      reason = 'A pleasant evening — sensitive lungs may want to keep it short.';
    } else if (feelsLike <= 14) {
      reason = 'Crisp after dark — take a jacket along.';
    } else if (feelsLike >= 29) {
      reason = 'Still warm after sunset — choose a breezy spot.';
    } else {
      reason = 'A pleasant evening to head out — light layers should do.';
    }
  } else if (status === 'caution') {
    if (isThunderCode(weatherCode)) {
      reason = 'Thunder is possible later — an indoor plan is the safer bet.';
    } else if (eveningRainChance >= 48 || eveningRain < 58) {
      reason = 'Showers are likely later — a covered patio or indoor plan is safer.';
    } else if (usAqi != null && usAqi >= 100) {
      reason = 'Air is rough for sensitive groups — keep it short or stay in.';
    } else if (feelsLike >= 33) {
      reason = 'Still hot after dark — pick somewhere cool and breezy.';
    } else if (feelsLike <= 9) {
      reason = 'Cold night — layer up or keep the plan cosy.';
    } else {
      reason = 'A bit blustery after dark — keep plans close to home.';
    }
  } else if (isThunderCode(weatherCode)) {
    reason = 'Lightning risk tonight — keep plans indoors.';
  } else if (eveningRainChance >= 70) {
    reason = 'Showers are almost certain later — make it a night in.';
  } else if (usAqi != null && usAqi >= 150) {
    reason = 'Unhealthy air tonight — better to stay in.';
  } else if (feelsLike >= 36) {
    reason = 'Too hot for open-air plans — keep it cool and indoors.';
  } else if (feelsLike <= 2) {
    reason = 'Freezing night — a cosy indoor plan is the way to go.';
  } else {
    reason = 'Not the night for open-air plans — keep it cosy indoors.';
  }

  return { id: 'evening', title: 'Evening out', status, statusLabel: ACTIVITY_LABEL[status], reason };
}

export function buildSkyReport(bundle: WeatherBundle): SkyReport {
  const { current, hourly, daily, air } = bundle;
  const currentHourIndex = findCurrentHourIndex(hourly, current.time);
  const isDay = current.is_day === 1;
  const weather = getWeatherInfo(current.weather_code, isDay);
  const uvNow = Math.max(0, finite(hourly.uv_index[currentHourIndex], 0));
  const uvMaxToday = Math.max(0, finite(daily.uv_index_max[0], uvNow));
  const visibilityMeters = hourly.visibility[currentHourIndex];
  const visibilityKm =
    typeof visibilityMeters === 'number' && Number.isFinite(visibilityMeters) ? visibilityMeters / 1000 : null;
  const rainChanceNext6h = maxRange(hourly.precipitation_probability, currentHourIndex, currentHourIndex + 6);
  const eveningRainChance = computeEveningRainChance(hourly, currentHourIndex, current.time);
  const usAqi = air.usAqi;

  const scored = scoreCurrentSky({
    apparentTemperature: current.apparent_temperature,
    windSpeedKmh: current.wind_speed_10m,
    windGustKmh: current.wind_gusts_10m,
    uvIndex: uvNow,
    rainChanceNext6h,
    precipitationNow: Math.max(0, finite(current.precipitation, 0)),
    weatherCode: current.weather_code,
    usAqi,
    visibilityKm,
  });

  const band = bandInfo(scored.band);
  const factors: FactorRow[] = FACTOR_META.map((meta) => ({
    key: meta.key,
    label: meta.label,
    weight: meta.weight,
    score: scored.factors[meta.key],
    description: meta.description,
  }));

  const { verdict, summary } = describeConditions({
    info: weather,
    weatherCode: current.weather_code,
    feelsLike: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    windSpeed: current.wind_speed_10m,
    uvNow,
    uvMax: uvMaxToday,
    rainChanceNext6h,
    precipitationNow: Math.max(0, finite(current.precipitation, 0)),
    usAqi,
    band: scored.band,
    factors: scored.factors,
  });

  const activityInput: ActivityInput = {
    info: weather,
    weatherCode: current.weather_code,
    feelsLike: current.apparent_temperature,
    windSpeed: current.wind_speed_10m,
    uvNow,
    uvMax: uvMaxToday,
    rainChanceNext6h,
    eveningRainChance,
    usAqi,
    factors: scored.factors,
  };

  const activities: ActivityInsight[] = [
    buildOutdoor(activityInput),
    buildCommute(activityInput),
    buildWorkout(activityInput),
    buildEvening(activityInput),
  ];

  return {
    score: scored.score,
    band: scored.band,
    bandLabel: band.label,
    blurb: band.blurb,
    verdict,
    summary,
    factors,
    factorScores: scored.factors,
    activities,
    weather,
    caps: scored.caps,
    currentHourIndex,
    currentHourLabel: formatHour(current.time),
    rainChanceNext6h,
    uvNow,
    uvMaxToday,
    visibilityKm,
    eveningRainChance,
    bestFor: activities.filter((a) => a.status === 'perfect' || a.status === 'good').map((a) => a.title),
  };
}

export interface DailyOutlookItem {
  index: number;
  date: string;
  high: number;
  low: number;
  weatherCode: number;
  weatherLabel: string;
  rainChance: number;
  uvMax: number;
  sunrise: string;
  sunset: string;
  score: number;
  band: BandKey;
  isToday: boolean;
}

export function buildDailyOutlook(bundle: WeatherBundle): DailyOutlookItem[] {
  const { daily, air } = bundle;
  const usAqi = air.usAqi;
  return daily.time.map((date, index) => {
    const weatherCode = finite(daily.weather_code[index], 0);
    const high = finite(daily.temperature_2m_max[index], 0);
    const low = finite(daily.temperature_2m_min[index], 0);
    const apparentMax = finite(daily.apparent_temperature_max[index], high);
    const rainChance = finite(daily.precipitation_probability_max[index], 0);
    const precipitationSum = finite(daily.precipitation_sum[index], 0);
    const windMax = finite(daily.wind_speed_10m_max[index], 0);
    const uvMax = finite(daily.uv_index_max[index], 0);
    const scored = scoreDailySky({
      apparentMax,
      rainChanceMax: rainChance,
      precipitationSum,
      weatherCode,
      windMaxKmh: windMax,
      uvIndexMax: uvMax,
      usAqi,
    });
    return {
      index,
      date,
      high,
      low,
      weatherCode,
      weatherLabel: getWeatherInfo(weatherCode, true).label,
      rainChance,
      uvMax,
      sunrise: daily.sunrise[index] ?? '',
      sunset: daily.sunset[index] ?? '',
      score: scored.score,
      band: scored.band,
      isToday: index === 0,
    };
  });
}

export interface HourlyPoint {
  index: number;
  time: string;
  label: string;
  temperature: number;
  weatherCode: number;
  isDay: boolean;
  rainChance: number;
  isNow: boolean;
}

export function buildHourlyPoints(bundle: WeatherBundle, currentHourIndex: number, count = 24): HourlyPoint[] {
  const { hourly } = bundle;
  const points: HourlyPoint[] = [];
  for (let offset = 0; offset < count; offset += 1) {
    const index = currentHourIndex + offset;
    const time = hourly.time[index];
    if (!time) break;
    points.push({
      index,
      time,
      label: offset === 0 ? 'Now' : formatHour(time),
      temperature: finite(hourly.temperature_2m[index], 0),
      weatherCode: finite(hourly.weather_code[index], 0),
      isDay: (hourly.is_day[index] ?? 1) === 1,
      rainChance: finite(hourly.precipitation_probability[index], 0),
      isNow: offset === 0,
    });
  }
  return points;
}

export interface SunInfo {
  sunriseLabel: string;
  sunsetLabel: string;
  daylightLabel: string;
  progress: number | null;
  state: 'before' | 'day' | 'after';
  uvMax: number;
}

export function buildSunInfo(bundle: WeatherBundle): SunInfo {
  const { daily, current } = bundle;
  const sunrise = daily.sunrise[0] ?? '';
  const sunset = daily.sunset[0] ?? '';
  const uvMax = finite(daily.uv_index_max[0], 0);
  const sunriseLabel = sunrise ? formatClock(sunrise) : '—';
  const sunsetLabel = sunset ? formatClock(sunset) : '—';
  const daylightLabel = formatDaylight(finite(daily.daylight_duration[0], 0));

  if (!sunrise || !sunset) {
    return { sunriseLabel, sunsetLabel, daylightLabel, progress: null, state: 'day', uvMax };
  }

  const nowMinutes = getLocalMinutes(current.time);
  const riseMinutes = getLocalMinutes(sunrise);
  const setMinutes = getLocalMinutes(sunset);
  let state: SunInfo['state'] = 'day';
  if (nowMinutes < riseMinutes) state = 'before';
  else if (nowMinutes > setMinutes) state = 'after';

  const total = setMinutes - riseMinutes;
  const progress = total > 0 ? clamp((nowMinutes - riseMinutes) / total, 0, 1) : 0;

  return {
    sunriseLabel,
    sunsetLabel,
    daylightLabel,
    progress: state === 'day' ? progress : null,
    state,
    uvMax,
  };
}

function formatClock(iso: string): string {
  const hour = Number(iso.slice(11, 13));
  const minute = Number(iso.slice(14, 16));
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return '—';
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${String(minute).padStart(2, '0')} ${suffix}`;
}
