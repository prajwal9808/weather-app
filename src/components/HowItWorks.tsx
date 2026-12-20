import {
  CloudRain,
  Leaf,
  ShieldCheck,
  SunMedium,
  Thermometer,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import { FACTOR_META, SCORE_BANDS, type FactorKey } from '../lib/score';

const FACTOR_ICONS: Record<FactorKey, LucideIcon> = {
  comfort: Thermometer,
  rain: CloudRain,
  wind: Wind,
  uv: SunMedium,
  air: Leaf,
};

const SCALE_ORDER = [...SCORE_BANDS].reverse();

export function HowItWorks() {
  return (
    <section className="method" id="how-it-works" aria-labelledby="method-title">
      <div className="method__grid">
        <div className="method__intro">
          <span className="eyebrow eyebrow--light">
            <ShieldCheck size={14} aria-hidden="true" />
            Inside SkyScore
          </span>
          <h2 id="method-title" className="serif method__title">
            A weather score you can <em>actually read.</em>
          </h2>
          <p className="method__lead">
            SkyScore turns the five things that shape your day into one number from 0 to 100. Higher
            means easier to be out and about. It’s a lifestyle guide, not an official weather warning.
          </p>

          <div className="method__scale" aria-label="SkyScore bands from unfavourable to excellent">
            <div className="method__scale-bar" aria-hidden="true">
              {SCALE_ORDER.map((band) => (
                <span
                  key={band.key}
                  className={`tone-${band.key}`}
                  style={{ flexGrow: band.max - band.min + 1 }}
                />
              ))}
            </div>
            <div className="method__scale-labels">
              {SCALE_ORDER.map((band) => (
                <span key={band.key} style={{ flexGrow: band.max - band.min + 1 }}>
                  <strong>{band.label}</strong>
                  <small>
                    {band.min}–{band.max}
                  </small>
                </span>
              ))}
            </div>
          </div>
        </div>

        <ol className="method__factors">
          {FACTOR_META.map((factor, index) => {
            const Icon = FACTOR_ICONS[factor.key];
            return (
              <li key={factor.key} className="method-factor">
                <span className="method-factor__num">{String(index + 1).padStart(2, '0')}</span>
                <span className="method-factor__icon">
                  <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                </span>
                <div className="method-factor__body">
                  <div className="method-factor__top">
                    <h3>{factor.label}</h3>
                    <span>{Math.round(factor.weight * 100)}%</span>
                  </div>
                  <p>{factor.description}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="method__foot">
        SkyScore is calculated from live conditions and the next six hours of forecast. Severe
        conditions such as thunderstorms, heavy rain, extreme temperatures and unhealthy air put a
        ceiling on the score. Weather data by Open-Meteo. Always check official warnings for severe
        weather.
      </p>
    </section>
  );
}
