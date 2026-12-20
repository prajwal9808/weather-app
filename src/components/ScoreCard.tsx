import { Info, Sparkles } from 'lucide-react';
import type { SkyReport } from '../lib/derive';
import { bandFor, bandInfo } from '../lib/score';
import { ScoreGauge } from './ScoreGauge';

interface ScoreCardProps {
  report: SkyReport;
  onHowItWorks: () => void;
}

export function ScoreCard({ report, onHowItWorks }: ScoreCardProps) {
  const band = bandInfo(report.band);

  return (
    <aside className="score-card card" aria-label="SkyScore weather assessment">
      <div className="card-head">
        <span className="eyebrow">
          <Sparkles size={13} aria-hidden="true" />
          SkyScore
        </span>
        <button type="button" className="text-link" onClick={onHowItWorks}>
          <Info size={14} aria-hidden="true" />
          How it’s scored
        </button>
      </div>

      <ScoreGauge score={report.score} band={report.band} />

      <div className="score-card__summary">
        <div className="score-card__badge-row">
          <span className={`band-badge tone-${report.band}`}>{report.bandLabel}</span>
          <span className="score-card__range">
            {band.min}–{band.max} · {band.blurb}
          </span>
        </div>
        <h2 className="serif score-card__verdict">{report.verdict}</h2>
        <p className="score-card__blurb">{report.summary}</p>
      </div>

      <div className="score-factors" aria-label="What shapes this score">
        {report.factors.map((factor) => (
          <div className="factor" key={factor.key} title={factor.description}>
            <div className="factor__top">
              <span className="factor__label">
                {factor.label}
                <span className="factor__weight">{Math.round(factor.weight * 100)}%</span>
              </span>
              <span className="factor__score">{factor.score}</span>
            </div>
            <div
              className="factor__bar"
              role="meter"
              aria-label={`${factor.label} factor`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={factor.score}
            >
              <span
                className={`factor__fill tone-${bandFor(factor.score)}`}
                style={{ width: `${Math.max(4, factor.score)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
