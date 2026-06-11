import { useState } from 'react';
import api from '../../api/axios';
import ScoreExplainer from './ScoreExplainer';

const VERDICT_COLOR = {
  'Strong Match': '#22c55e',
  'Good Match': '#3b82f6',
  'Partial Match': '#f59e0b',
  'Weak Match': '#ef4444',
};

function ScoreBar({ label, value, color }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 13, color: 'var(--text2)' }}>{label}</span>
        <span style={{ fontSize: 13, fontWeight: 700, color }}>{value}%</span>
      </div>
      <div style={{ height: 6, background: 'var(--bg3)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${value}%`, background: color, borderRadius: 3, transition: 'width 0.7s ease' }} />
      </div>
    </div>
  );
}

function Section({ emoji, title, color, items }) {
  if (!items?.length) return null;
  return (
    <div className="card" style={{ padding: '16px 20px' }}>
      <div style={{ fontWeight: 600, marginBottom: 10, color, fontSize: 14 }}>{emoji} {title}</div>
      <ul style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((item, i) => (
          <li key={i} style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.65 }}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export default function JobMatchScore() {
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setResult(null); setLoading(true);
    try {
      const res = await api.post('/ai/job-match', { resumeText, jobDescription });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to score match');
    } finally {
      setLoading(false);
    }
  };

  const overall = result?.overall_score ?? 0;
  const verdictColor = VERDICT_COLOR[result?.verdict] || '#6366f1';

  return (
    <div>
      <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 20 }}>
        Get a multi-dimensional analysis of how well your resume matches a job description.
      </p>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label>Your Resume</label>
          <textarea value={resumeText} onChange={e => setResumeText(e.target.value)} placeholder="Paste resume…" rows={7} />
        </div>
        <div>
          <label>Job Description</label>
          <textarea value={jobDescription} onChange={e => setJobDescription(e.target.value)} placeholder="Paste job description…" rows={7} />
        </div>
        <div>
          <button className="btn btn-primary" type="submit" disabled={loading || !resumeText.trim() || !jobDescription.trim()}>
            {loading ? '⏳ Analyzing…' : '🎯 Analyze Match'}
          </button>
        </div>
      </form>

      {error && (
        <div style={{ marginTop: 16, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 8, padding: '12px 16px', fontSize: 13 }}>
          ❌ {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Overall + verdict */}
          <div className="card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20, flexWrap: 'wrap' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 56, fontWeight: 800, color: verdictColor, lineHeight: 1 }}>{overall}%</div>
                <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>Overall Match</div>
              </div>
              <div>
                <span style={{ background: `${verdictColor}22`, color: verdictColor, borderRadius: 8, padding: '6px 16px', fontWeight: 700, fontSize: 15 }}>
                  {result.verdict}
                </span>
                {result.cover_letter_angle && (
                  <div style={{ marginTop: 10, fontSize: 13, color: 'var(--text2)', maxWidth: 400, lineHeight: 1.5 }}>
                    💌 <em>{result.cover_letter_angle}</em>
                  </div>
                )}
              </div>
            </div>

            {/* Sub-scores */}
            <ScoreBar label="Skills Match"      value={result.skill_match ?? 0}      color="#6366f1" />
            <ScoreBar label="Experience Match"  value={result.experience_match ?? 0}  color="#3b82f6" />
            <ScoreBar label="Project Match"     value={result.project_match ?? 0}     color="#22c55e" />
          </div>

          <Section emoji="✅" title="Matched Skills"       color="#22c55e" items={result.matched_skills} />
          <Section emoji="❌" title="Missing Skills"       color="#ef4444" items={result.missing_skills} />
          <Section emoji="⚠️" title="Interview Risk Areas" color="#f59e0b" items={result.interview_risk_areas} />

          {/* Explainability — shows the formula and component weights */}
          <ScoreExplainer
            breakdown={result.score_breakdown}
            formula={result.score_formula}
            whyThisScore={result.why_this_score}
          />

          {/* Recommended projects */}
          {result.recommended_projects?.length > 0 && (
            <div>
              <div style={{ fontWeight: 600, marginBottom: 10, color: 'var(--accent)', fontSize: 14 }}>🛠️ Recommended Projects to Close the Gap</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {result.recommended_projects.map((p, i) => (
                  <div key={i} className="card" style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{p.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--accent)', marginBottom: 6 }}>{p.stack}</div>
                    <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>{p.why}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
