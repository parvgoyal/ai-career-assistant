/**
 * ScoreExplainer — shows exactly WHY a score was computed.
 * This is the explainability layer that separates this from "just calling an API".
 */

const COMPONENT_LABELS = {
  skill_breadth: 'Skill Breadth',
  skill_depth:   'Skill Depth',
  structure:     'Resume Structure',
  experience:    'Experience',
  skill:         'Skill Match',
  keyword:       'Keyword Density',
};

function ComponentBar({ label, score, weight, reason }) {
  const color = score >= 70 ? '#22c55e' : score >= 45 ? '#f59e0b' : '#ef4444';
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, flexWrap: 'wrap', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{label}</span>
          <span style={{ fontSize: 11, color: 'var(--text3)', background: 'var(--bg3)', padding: '1px 6px', borderRadius: 4 }}>{weight}</span>
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color }}>{score}/100</span>
      </div>
      <div style={{ height: 6, background: 'var(--bg3)', borderRadius: 3, overflow: 'hidden', marginBottom: 4 }}>
        <div style={{ height: '100%', width: `${score}%`, background: color, borderRadius: 3, transition: 'width 0.7s ease' }} />
      </div>
      {reason && <div style={{ fontSize: 11, color: 'var(--text3)', lineHeight: 1.5 }}>{reason}</div>}
    </div>
  );
}

export default function ScoreExplainer({ breakdown, formula, whyThisScore, structureAudit }) {
  if (!breakdown) return null;

  return (
    <div className="card" style={{ padding: '20px 24px' }}>
      <div style={{ fontWeight: 600, marginBottom: 4, fontSize: 14, color: 'var(--text)' }}>
        🔬 Score Breakdown <span style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 400 }}>(computed by rule-based engine, not AI)</span>
      </div>

      {formula && (
        <div style={{ fontSize: 11, color: 'var(--accent)', fontFamily: 'monospace', background: 'var(--bg3)', padding: '6px 10px', borderRadius: 6, marginBottom: 14, marginTop: 8 }}>
          {formula}
        </div>
      )}

      {Object.entries(breakdown).map(([key, val]) => (
        <ComponentBar
          key={key}
          label={COMPONENT_LABELS[key] || key}
          score={typeof val === 'object' ? val.score : val}
          weight={typeof val === 'object' ? val.weight : ''}
          reason={typeof val === 'object' ? val.reason : ''}
        />
      ))}

      {whyThisScore && (
        <div style={{ marginTop: 12, padding: '10px 12px', background: 'rgba(99,102,241,0.08)', borderRadius: 8, borderLeft: '3px solid var(--accent)' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent)', marginBottom: 3 }}>WHY THIS SCORE?</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.6 }}>{whyThisScore}</div>
        </div>
      )}

      {structureAudit && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', marginBottom: 8 }}>Resume Structure Audit</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {structureAudit.passing?.map((item, i) => (
              <span key={i} style={{ fontSize: 11, background: 'rgba(34,197,94,0.1)', color: '#22c55e', borderRadius: 6, padding: '3px 8px' }}>✓ {item}</span>
            ))}
            {structureAudit.failing?.map((item, i) => (
              <span key={i} style={{ fontSize: 11, background: 'rgba(239,68,68,0.1)', color: '#ef4444', borderRadius: 6, padding: '3px 8px' }}>✗ {item}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
