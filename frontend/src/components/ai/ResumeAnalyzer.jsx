import { useState } from 'react';
import api from '../../api/axios';
import ScoreExplainer from './ScoreExplainer';
import ScoreHistory from './ScoreHistory';

const SENIORITY_COLOR = { Junior: '#3b82f6', Mid: '#f59e0b', Senior: '#22c55e', Staff: '#8b5cf6' };

function ScoreRing({ score }) {
  const color = score >= 70 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444';
  const label = score >= 70 ? 'Strong' : score >= 50 ? 'Average' : 'Needs Work';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
      <div style={{ position: 'relative', width: 96, height: 96, flexShrink: 0 }}>
        <svg width="96" height="96" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="48" cy="48" r="40" fill="none" stroke="var(--bg3)" strokeWidth="8" />
          <circle cx="48" cy="48" r="40" fill="none" stroke={color} strokeWidth="8"
            strokeDasharray={`${(score / 100) * 251.2} 251.2`}
            strokeLinecap="round" style={{ transition: 'stroke-dasharray 0.8s ease' }} />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 22, fontWeight: 800, color }}>{score}</span>
        </div>
      </div>
      <div>
        <div style={{ fontSize: 20, fontWeight: 700, color }}>{label}</div>
        <div style={{ color: 'var(--text2)', fontSize: 13, marginTop: 2 }}>Resume Score out of 100</div>
        <div style={{ height: 6, width: 160, background: 'var(--bg3)', borderRadius: 3, marginTop: 10, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${score}%`, background: color, borderRadius: 3, transition: 'width 0.8s ease' }} />
        </div>
      </div>
    </div>
  );
}

function Section({ emoji, title, color, items }) {
  if (!items?.length) return null;
  return (
    <div className="card" style={{ padding: '16px 20px' }}>
      <div style={{ fontWeight: 600, marginBottom: 10, color, fontSize: 14 }}>{emoji} {title}</div>
      <ul style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>
        {items.map((item, i) => (
          <li key={i} style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.65 }}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function ActionPlan({ plan }) {
  const [done, setDone] = useState({});
  if (!plan) return null;

  return (
    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text)' }}>📅 Your 7-Day Action Plan</h3>

      {/* Timeline */}
      <div className="card" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {plan['7_day_plan']?.map((task, i) => (
            <div key={i} style={{ display: 'flex', gap: 14, paddingBottom: 16, position: 'relative' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                <div
                  onClick={() => setDone(d => ({ ...d, [i]: !d[i] }))}
                  style={{
                    width: 28, height: 28, borderRadius: '50%', cursor: 'pointer',
                    background: done[i] ? '#22c55e' : 'var(--bg3)',
                    border: `2px solid ${done[i] ? '#22c55e' : 'var(--border)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, color: done[i] ? '#fff' : 'var(--text3)',
                    transition: 'all 0.2s', flexShrink: 0,
                  }}>
                  {done[i] ? '✓' : i + 1}
                </div>
                {i < (plan['7_day_plan'].length - 1) && (
                  <div style={{ width: 2, flex: 1, background: done[i] ? '#22c55e' : 'var(--border)', marginTop: 4, minHeight: 16 }} />
                )}
              </div>
              <div style={{ flex: 1, paddingTop: 4 }}>
                <p style={{
                  margin: 0, fontSize: 13, color: done[i] ? 'var(--text3)' : 'var(--text)',
                  lineHeight: 1.6, textDecoration: done[i] ? 'line-through' : 'none',
                }}>{task}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick wins */}
      {plan.quick_wins?.length > 0 && (
        <div className="card" style={{ padding: '16px 20px', borderColor: 'rgba(34,197,94,0.3)' }}>
          <div style={{ fontWeight: 600, marginBottom: 10, color: '#22c55e', fontSize: 14 }}>⚡ Quick Wins (Do Today)</div>
          <ul style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {plan.quick_wins.map((w, i) => (
              <li key={i} style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.6 }}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Project ideas */}
      {plan.project_ideas?.length > 0 && (
        <div>
          <div style={{ fontWeight: 600, marginBottom: 10, color: 'var(--accent)', fontSize: 14 }}>🛠️ Project Ideas</div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {plan.project_ideas.map((p, i) => (
              <div key={i} className="card" style={{ flex: '1 1 220px', padding: '14px 16px' }}>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{p.title}</div>
                <div style={{ fontSize: 12, color: 'var(--accent)', marginBottom: 6 }}>{p.stack}</div>
                <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>{p.description}</div>
                {p.estimated_hours && (
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 8 }}>⏱ ~{p.estimated_hours}h</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ResumeAnalyzer() {
  const [resumeText, setResumeText] = useState('');
  const [result, setResult] = useState(null);
  const [actionPlan, setActionPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPlan, setShowPlan] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!resumeText.trim()) return;
    setError(''); setResult(null); setActionPlan(null); setShowPlan(false); setLoading(true);
    try {
      const res = await api.post('/ai/resume-analysis', { resumeText });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const handleActionPlan = async () => {
    if (!result) return;
    setPlanLoading(true);
    setShowPlan(true);
    try {
      const res = await api.post('/ai/action-plan', { resumeText, analysisResult: result });
      setActionPlan(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate plan');
      setShowPlan(false);
    } finally {
      setPlanLoading(false);
    }
  };

  return (
    <div>
      <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 20 }}>
        Get a strict, recruiter-level review of your resume with a personalized 7-day improvement plan.
      </p>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 14 }}>
          <label>Resume Text</label>
          <textarea value={resumeText} onChange={e => setResumeText(e.target.value)}
            placeholder="Paste your full resume here…" rows={10} />
          <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4, textAlign: 'right' }}>
            {resumeText.length} / 10,000
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" type="submit" disabled={loading || !resumeText.trim()}>
            {loading ? '⏳ Analyzing…' : '✨ Analyze Resume'}
          </button>
          {result && !showPlan && (
            <button type="button" className="btn btn-ghost" onClick={handleActionPlan} disabled={planLoading}
              style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}>
              {planLoading ? '⏳ Generating…' : '📅 Generate 7-Day Plan'}
            </button>
          )}
          {result && (
            <button type="button" className="btn btn-ghost" onClick={() => { setResult(null); setResumeText(''); setActionPlan(null); setShowPlan(false); }}>
              Clear
            </button>
          )}
        </div>
      </form>

      {error && (
        <div style={{ marginTop: 16, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 8, padding: '12px 16px', fontSize: 13 }}>
          ❌ {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Score + meta */}
          <div className="card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
              <ScoreRing score={result.score ?? 0} />
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {result.seniorityLevel && (
                  <span style={{ background: 'var(--bg3)', border: `1px solid ${SENIORITY_COLOR[result.seniorityLevel] || 'var(--border)'}`, color: SENIORITY_COLOR[result.seniorityLevel] || 'var(--text2)', borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>
                    {result.seniorityLevel} Level
                  </span>
                )}
                {result.targetRoles?.map((r, i) => (
                  <span key={i} style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)', color: '#6366f1', borderRadius: 20, padding: '4px 12px', fontSize: 12 }}>{r}</span>
                ))}
              </div>
            </div>
          </div>

          <Section emoji="💪" title="Strengths"               color="#22c55e" items={result.strengths} />
          <Section emoji="⚠️"  title="Weaknesses"             color="#ef4444" items={result.weaknesses} />
          <Section emoji="💡"  title="Actionable Suggestions"  color="#6366f1" items={result.suggestions} />
          <Section emoji="🔑"  title="Missing Keywords"        color="#f59e0b" items={result.missingKeywords} />
          <Section emoji="🚀"  title="Skills to Build"         color="#3b82f6" items={result.skillsToImprove} />

          {/* Explainability — shows exactly HOW score was computed */}
          <ScoreExplainer
            breakdown={result.score_breakdown}
            formula={result.score_formula}
            whyThisScore={result.why_this_score}
            structureAudit={result.structure_audit}
          />

          {/* Progress tracking */}
          <div className="card" style={{ padding: '20px 24px' }}>
            <div style={{ fontWeight: 600, marginBottom: 14, fontSize: 14, color: 'var(--text)' }}>
              📈 Score History
            </div>
            <ScoreHistory />
          </div>

          {showPlan && (
            planLoading
              ? <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--text2)' }}>⏳ Building your personalized 7-day plan…</div>
              : <ActionPlan plan={actionPlan} />
          )}
        </div>
      )}
    </div>
  );
}
