import { Bike, Briefcase, Coffee, Footprints } from 'lucide-react';
import type { ActivityId, SkyReport } from '../lib/derive';

const ACTIVITY_ICONS: Record<ActivityId, typeof Footprints> = {
  outdoor: Footprints,
  commute: Briefcase,
  workout: Bike,
  evening: Coffee,
};

interface DayDecodedProps {
  report: SkyReport;
}

export function DayDecoded({ report }: DayDecodedProps) {
  return (
    <section className="card decoded" aria-labelledby="decoded-title">
      <header className="section-head">
        <div>
          <span className="eyebrow">The day, decoded</span>
          <h2 id="decoded-title" className="serif section-title">
            What this weather means <em>for you.</em>
          </h2>
        </div>
        <p className="section-head__aside">A quick read on your plans, before you step out.</p>
      </header>

      <div className="decoded__grid">
        {report.activities.map((activity) => {
          const Icon = ACTIVITY_ICONS[activity.id];
          return (
            <article key={activity.id} className={`activity activity--${activity.status}`}>
              <div className="activity__top">
                <span className="activity__icon">
                  <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
                </span>
                <span className={`status-pill status-pill--${activity.status}`}>
                  <span className="status-pill__dot" aria-hidden="true" />
                  {activity.statusLabel}
                </span>
              </div>
              <h3 className="activity__title">{activity.title}</h3>
              <p className="activity__reason">{activity.reason}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
