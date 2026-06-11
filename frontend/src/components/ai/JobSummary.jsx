import { useState } from 'react';
import api from '../../api/axios';

function Section({ emoji, title, color, items }) {
  if (!items?.length) return null;
  return (
    <div className="card" style={{ padding: '16px 20px' }}>
      <div style={{ fontWeight: 600, marginBottom: 10, color, fontSize: 14 }}>{emoji} {title}</div>
      <ul style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((item, i) => <li key={i} style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.65 }}>{item}</li>)}
      </ul>
    </div>
  );
}

export default function JobSummary() {
  const [jobDescription, setJobDescription] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setResult(null); setLoading(true);
    try {
      const res = await api.post('/ai/job-summary', { jobDescription });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Summary failed');
    } finally {
      setLoading(false);
    }
  };

  const STAGE_COLOR = { Startup: '#f59e0b', Enterprise: '#3b82f6', Growth: '#22c55e', Unknown: '#64748b' };
  const stageColor = result ? (STAGE_COLOR[result.company_stage] || STAGE_COLOR.Unknown) : '#64748b';

  return (
    <div>
      <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 20 }}>
        Quickly decode any job posting — requirements, red flags, interview topics, and company signals.
      </p>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 14 }}>
          <label>Job Description</label>
          <textarea value={jobDescription} onChange={e => setJobDescription(e.target.value)}
            placeholder="Paste the full job description…" rows={10} />
        </div>
        <button className="btn btn-primary" type="submit" disabled={loading || !jobDescription.trim()}>
          {loading ? '⏳ Analyzing…' : '📋 Decode Job Posting'}
        </button>
      </form>

      {error && (
        <div style={{ marginTop: 16, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 8, padding: '12px 16px', fontSize: 13 }}>
          ❌ {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Header card */}
          <div className="card" style={{ padding: '20px 24px' }}>
            <div style={{ display: 'flex', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
              {result.company_stage && result.company_stage !== 'Unknown' && (
                <span style={{ background: `${stageColor}22`, color: stageColor, borderRadius: 8, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>
                  {result.company_stage}
                </span>
              )}
              {result.salary_signals && result.salary_signals !== 'Not disclosed' && (
                <span style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', borderRadius: 8, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>
                  💰 {result.salary_signals}
                </span>
              )}
            </div>
            <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.7, margin: 0 }}>{result.summary}</p>
          </div>

          <Section emoji="✅" title="Must-Have Requirements"    color="#22c55e" items={result.keyRequirements} />
          <Section emoji="⭐" title="Nice to Have"              color="#f59e0b" items={result.niceToHave} />
          <Section emoji="🎯" title="Interview Topics to Prep"  color="#6366f1" items={result.interview_likely_topics} />
          {result.red_flags?.length > 0 && (
            <Section emoji="🚩" title="Red Flags"               color="#ef4444" items={result.red_flags} />
          )}
        </div>
      )}
    </div>
  );
}
