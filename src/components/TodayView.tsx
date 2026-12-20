import type { Place, WeatherBundle } from '../types';
import type { SkyReport } from '../lib/derive';
import { formatTemp, formatWind, relativeUpdated } from '../lib/format';
import { feelsLikeInfo, humidityInfo, rainChanceInfo, uvInfo, windInfo } from '../lib/weather';
import { WeatherGlyph } from './WeatherGlyph';
import { WeatherScene } from './WeatherScene';
import ScoreCard from './ScoreCard';
import ActivityRow from './ActivityRow';

interface TodayViewProps {
  place: Place;
  bundle: WeatherBundle;
  report: SkyReport;
}

export default function TodayView({ place, bundle, report }: TodayViewProps) {
  const { current } = bundle;
  const { weather, activities, verdict, summary } = report;
  const isDay = current.is_day === 1;

  const bandColor: Record<string, string> = {
    excellent: 'var(--green)',
    good: 'var(--green)',
    fair: 'var(--amber)',
    poor: 'var(--orange)',
    unfavourable: 'var(--red)',
  };

  return (
    <section className="today">
      <div className="today-header">
        <div className="place">{place.name}, {place.country}</div>
        <div className="updated">{relativeUpdated(bundle.fetchedAt, Date.now())}</div>
      </div>

      <div className="scene-wrap">
        <WeatherScene kind={weather.kind} isDay={isDay} />
      </div>

      <div className="temp-row">
        <WeatherGlyph kind={weather.kind} isDay={isDay} size={44} strokeWidth={2} className="glyph" />
        <div className="temp">{formatTemp(current.temperature_2m, 'metric')}</div>
      </div>

      <div className="condition">{weather.label}</div>
      <div className="feels">{feelsLikeInfo(current.apparent_temperature, current.temperature_2m)}</div>

      <div className="metrics">
        <div className="metric">
          <span className="value">{current.relative_humidity_2m}%</span>
          <span className="label">Humidity</span>
          <span className="meta">{humidityInfo(current.relative_humidity_2m).label}</span>
        </div>
        <div className="metric">
          <span className="value">{formatWind(current.wind_speed_10m, 'metric')}</span>
          <span className="label">Wind</span>
          <span className="meta">{windInfo(current.wind_speed_10m)}</span>
        </div>
        <div className="metric">
          <span className="value">{Math.round(current.uv_index ?? 0)}</span>
          <span className="label">UV index</span>
          <span className="meta">{uvInfo(current.uv_index ?? 0).label}</span>
        </div>
        <div className="metric">
          <span className="value">{Math.max(0, current.precipitation ?? 0)} mm</span>
          <span className="label">Precipitation</span>
          <span className="meta">{rainChanceInfo(report.rainChanceNext6h)}</span>
        </div>
      </div>

      <ScoreCard report={report} bandColor={bandColor[report.band]} />

      <div className="insight">
        <div className="verdict">{verdict}</div>
        <p className="summary">{summary}</p>
      </div>

      <div className="activities">
        <h3>Suited for today</h3>
        <div className="activity-list">
          {activities.map((activity) => (
            <ActivityRow key={activity.id} activity={activity} />
          ))}
        </div>
      </div>
    </section>
  );
}
