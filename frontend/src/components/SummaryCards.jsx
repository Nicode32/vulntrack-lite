import { SEVERITIES } from '../constants';

// The row of numbers at the top: how many findings are open, fixed,
// and how many open ones there are at each severity.
export default function SummaryCards({ summary }) {
  if (!summary) return null;
  const { total, open, fixed, openBySeverity } = summary;

  return (
    <section className="summary" aria-label="Summary">
      <div className="card">
        <span className="card-label">Open</span>
        <span className="card-value">{open}</span>
        <span className="card-sub">of {total} total</span>
      </div>
      <div className="card">
        <span className="card-label">Fixed</span>
        <span className="card-value">{fixed}</span>
        <span className="card-sub">{total ? Math.round((fixed / total) * 100) : 0}% resolved</span>
      </div>
      <div className="card card-wide">
        <span className="card-label">Open by severity</span>
        <ul className="sev-counts">
          {[...SEVERITIES].reverse().map((s) => (
            <li key={s}>
              <span className={`badge sev-${s.toLowerCase()}`}>{s}</span>
              <strong>{openBySeverity[s]}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
