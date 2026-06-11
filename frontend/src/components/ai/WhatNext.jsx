import { useState } from 'react';
import api from '../../api/axios';

const PRIORITY_COLOR = { High: '#ef4444', Medium: '#f59e0b' };
const HEALTH_COLOR = { Healthy: '#22c55e', 'Needs Attention': '#f59e0b', Critical: '#ef4444' };

export default function WhatNext({ jobs = [] }) {
  const [resumeText, setResumeText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setResult(null); setLoading(true);
    try {
      const res = await api.post('/ai/next-steps', { resumeText, jobs });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const healthColor = result ? (HEALTH_COLOR[result.job_search_health] || '#6366f1') : '#6366f1';

  return (
    <div>
      <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 20 }}>
        Get a personalized career advisor analysis based on your resume and current job search activity.
      </p>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 14 }}>
          <label>Your Resume</label>
          <textarea value={resumeText} onChange={e => setResumeText(e.target.value)}
            placeholder="Paste your resume…" rows={8} />
        </div>
        <button className="btn btn-primary" type="submit" disabled={loading || !resumeText.trim()}>
          {loading ? '⏳ Analyzing…' : '🧭 What Should I Do Next?'}
        </button>
      </form>

      {error && (
        <div style={{ marginTop: 16, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 8, padding: '12px 16px', fontSize: 13 }}>
          ❌ {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Headline */}
          <div className="card" style={{ padding: '20px 24px', borderColor: 'rgba(99,102,241,0.4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>🔍 Key Insight</div>
              {result.job_search_health && (
                <span style={{ background: `${healthColor}22`, color: healthColor, borderRadius: 8, padding: '3px 10px', fontSize: 12, fontWeight: 600 }}>
                  Job Search: {result.job_search_health}
                </span>
              )}
            </div>
            <p style={{ fontSize: 14, color: 'var(--accent)', lineHeight: 1.6, margin: 0, fontStyle: 'italic' }}>
              "{result.headline_insight}"
            </p>
          </div>

          {/* Next 3 actions */}
          {result.next_3_actions?.length > 0 && (
            <div className="card" style={{ padding: '20px 24px' }}>
              <div style={{ fontWeight: 600, marginBottom: 14, color: 'var(--text)', fontSize: 14 }}>⚡ Your Next 3 Actions</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {result.next_3_actions.map((a, i) => (
                  <div key={i} style={{ display: 'flex', gap: 12, padding: '12px 14px', background: 'var(--bg3)', borderRadius: 8 }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%', background: PRIORITY_COLOR[a.priority] || '#6366f1',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0, marginTop: 1,
                    }}>{i + 1}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)', marginBottom: 3 }}>{a.action}</div>
                      <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5, marginBottom: 4 }}>{a.why}</div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <span style={{ fontSize: 11, color: 'var(--text3)' }}>⏱ {a.time_required}</span>
                        <span style={{ fontSize: 11, color: PRIORITY_COLOR[a.priority] || '#6366f1', fontWeight: 600 }}>{a.priority} Priority</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Observations */}
          {result.pattern_observations?.length > 0 && (
            <div className="card" style={{ padding: '16px 20px' }}>
              <div style={{ fontWeight: 600, marginBottom: 10, color: '#f59e0b', fontSize: 14 }}>🔎 Pattern Observations</div>
              <ul style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {result.pattern_observations.map((o, i) => <li key={i} style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.65 }}>{o}</li>)}
              </ul>
            </div>
          )}

          {/* Skill gap heatmap */}
          {result.skill_gap_heatmap && (
            <div className="card" style={{ padding: '16px 20px' }}>
              <div style={{ fontWeight: 600, marginBottom: 14, color: 'var(--text)', fontSize: 14 }}>🌡️ Skill Gap Heatmap</div>
              {[
                { key: 'critical', label: 'Critical (Learn Now)', color: '#ef4444' },
                { key: 'important', label: 'Important (Learn Soon)', color: '#f59e0b' },
                { key: 'optional', label: 'Optional (Nice to Have)', color: '#64748b' },
              ].map(({ key, label, color }) =>
                result.skill_gap_heatmap[key]?.length > 0 && (
                  <div key={key} style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color, marginBottom: 6 }}>{label}</div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {result.skill_gap_heatmap[key].map((s, i) => (
                        <span key={i} style={{ background: `${color}20`, color, borderRadius: 6, padding: '3px 10px', fontSize: 12 }}>{s}</span>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
