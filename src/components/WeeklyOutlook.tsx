import { Droplet, Sparkles } from 'lucide-react';
import type { Units, WeatherBundle } from '../types';
import { buildDailyOutlook } from '../lib/derive';
import {
  formatDateShort,
  formatTemp,
  formatWeekdayLong,
  formatWeekdayShort,
} from '../lib/format';
import { bandInfo } from '../lib/score';
import { getWeatherInfo } from '../lib/weather';
import { WeatherGlyph } from './WeatherGlyph';

interface WeeklyOutlookProps {
  bundle: WeatherBundle;
  units: Units;
}

export function WeeklyOutlook({ bundle, units }: WeeklyOutlookProps) {
  const outlook = buildDailyOutlook(bundle);
  if (outlook.length === 0) return null;

  const weekMin = Math.min(...outlook.map((day) => day.low));
  const weekMax = Math.max(...outlook.map((day) => day.high));
  const span = Math.max(1, weekMax - weekMin);

  const best = outlook.reduce((top, day) => (day.score > top.score ? day : top), outlook[0]);

  return (
    <section className="card weekly" aria-labelledby="weekly-title">
      <header className="section-head">
        <div>
          <span className="eyebrow">The week ahead</span>
          <h2 id="weekly-title" className="serif section-title">
            Pick your <em>best day.</em>
          </h2>
        </div>
        <span className="best-day-pill">
          <Sparkles size={14} aria-hidden="true" />
          {best.index === 0
            ? `Today leads the week · ${best.score}`
            : `Best day: ${formatWeekdayLong(best.date)} · ${best.score}`}
        </span>
      </header>

      <div className="weekly__list" role="list" aria-label="Seven day forecast with daily SkyScores">
        {outlook.map((day) => {
          const info = getWeatherInfo(day.weatherCode, true);
          const band = bandInfo(day.band);
          const left = ((day.low - weekMin) / span) * 100;
          const width = Math.max(7, ((day.high - day.low) / span) * 100);

          return (
            <div
              key={day.date}
              role="listitem"
              className={`week-row${day.isToday ? ' is-today' : ''}${day.index === best.index ? ' is-best' : ''}`}
              aria-label={`${day.isToday ? 'Today' : formatWeekdayLong(day.date)}: ${info.label}, high ${formatTemp(day.high, units)}, low ${formatTemp(day.low, units)}, SkyScore ${day.score}, ${band.label}`}
            >
              <div className="week-row__day">
                <strong>{formatWeekdayShort(day.date, day.isToday)}</strong>
                <span>{formatDateShort(day.date)}</span>
              </div>

              <div className="week-row__icon" title={info.label}>
                <WeatherGlyph kind={info.kind} isDay size={22} strokeWidth={1.9} />
              </div>

              <div className="week-row__cond">{info.label}</div>

              <div className="week-row__rain" title={`${day.rainChance}% chance of precipitation`}>
                <Droplet size={12} strokeWidth={2.2} aria-hidden="true" />
                {day.rainChance}%
              </div>

              <div className="week-row__range" aria-hidden="true">
                <span className="week-row__low">{formatTemp(day.low, units)}</span>
                <span className="week-row__track">
                  <span
                    className="week-row__fill"
                    style={{ left: `${left}%`, width: `${width}%` }}
                  />
                </span>
                <span className="week-row__high">{formatTemp(day.high, units)}</span>
              </div>

              <div
                className={`week-row__score tone-${day.band}`}
                title={`SkyScore ${day.score} · ${band.label}`}
              >
                <span className="week-row__score-dot" aria-hidden="true" />
                <strong>{day.score}</strong>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
