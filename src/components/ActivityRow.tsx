import type { ActivityInsight } from '../lib/derive';

interface ActivityRowProps {
  activity: ActivityInsight;
}

const STATUS_COLOR: Record<string, string> = {
  perfect: 'var(--green)',
  good: 'var(--lime)',
  caution: 'var(--amber)',
  avoid: 'var(--red)',
};

export default function ActivityRow({ activity }: ActivityRowProps) {
  return (
    <div className="activity-row">
      <div
        className="activity-badge"
        style={{ backgroundColor: STATUS_COLOR[activity.status] }}
      >
        {activity.statusLabel}
      </div>
      <div className="activity-body">
        <div className="title">{activity.title}</div>
        <div className="reason">{activity.reason}</div>
      </div>
    </div>
  );
}
