import type { SkyReport } from '../lib/derive';
import { bandInfo, FACTOR_META } from '../lib/score';

interface ScoreCardProps {
  report: SkyReport;
  bandColor: string;
}

export default function ScoreCard({ report, bandColor }: ScoreCardProps) {
  const { score, band, factorScores } = report;
  const bandCfg = bandInfo(band);
  const circumference = 264;

  return (
    <div className="score-card" style={{ '--score-color': bandColor } as React.CSSProperties}>
      <div className="score-header">
        <h2>Weather Credit Score</h2>
        <p>A credit-score-inspired read on how suitable today&rsquo;s weather is for your plans.</p>
      </div>

      <div className="score-display">
        <div className="score-circle">
          <svg viewBox="0 0 100 100" className="score-svg">
            <circle
              className="score-track"
              cx="50"
              cy="50"
              r="42"
              stroke="rgba(255, 255, 255, 0.10)"
              strokeWidth="10"
              fill="none"
            />
            <circle
              className="score-ring"
              cx="50"
              cy="50"
              r="42"
              stroke="var(--score-color)"
              strokeWidth="10"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - score / 100)}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.6s ease' }}
            />
          </svg>
          <div className="score-value">
            <span className="score-number">{score}<span className="out-of">/100</span></span>
          </div>
        </div>
        <div className="score-detail">
          <div className="score-band">{bandCfg.label}</div>
          <div className="score-blurb">{bandCfg.blurb}</div>
          <div className="score-verdict">{report.verdict}</div>
        </div>
      </div>

      <div className="factors">
        {FACTOR_META.map((meta) => {
          const factor = factorScores[meta.key];
          return (
            <div key={meta.key} className="factor-row">
              <span className="label">
                {meta.label} <span className="weight">{Math.round(meta.weight * 100)}%</span>
              </span>
              <span className="score">{factor}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
