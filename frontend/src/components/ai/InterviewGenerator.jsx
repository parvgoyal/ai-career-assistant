import { useState } from 'react';
import api from '../../api/axios';

function QuestionList({ emoji, title, color, items }) {
  if (!items?.length) return null;
  return (
    <div className="card" style={{ padding: '16px 20px' }}>
      <div style={{ fontWeight: 600, marginBottom: 12, color, fontSize: 14 }}>{emoji} {title}</div>
      <ol style={{ paddingLeft: 20, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((q, i) => (
          <li key={i} style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.65 }}>{q}</li>
        ))}
      </ol>
    </div>
  );
}

export default function InterviewGenerator() {
  const [role, setRole] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setResult(null); setLoading(true);
    try {
      const res = await api.post('/ai/interview-questions', { role });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate questions');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 20 }}>
        Get real-world interview questions actually asked at top tech companies for your target role.
      </p>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 14 }}>
          <label>Target Role</label>
          <input value={role} onChange={e => setRole(e.target.value)}
            placeholder="e.g. Senior Frontend Engineer, Staff Data Scientist, Backend Engineer…" />
        </div>
        <button className="btn btn-primary" type="submit" disabled={loading || !role.trim()}>
          {loading ? '⏳ Generating…' : '🎤 Generate Questions'}
        </button>
      </form>

      {error && (
        <div style={{ marginTop: 16, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 8, padding: '12px 16px', fontSize: 13 }}>
          ❌ {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {result.likely_topics?.length > 0 && (
            <div className="card" style={{ padding: '16px 20px', borderColor: 'rgba(99,102,241,0.3)' }}>
              <div style={{ fontWeight: 600, marginBottom: 10, color: 'var(--accent)', fontSize: 14 }}>📚 Top Topics to Study</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {result.likely_topics.map((t, i) => (
                  <span key={i} style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--accent)', borderRadius: 8, padding: '4px 12px', fontSize: 12, fontWeight: 500 }}>{t}</span>
                ))}
              </div>
            </div>
          )}
          <QuestionList emoji="💻" title="Technical Questions"   color="#6366f1" items={result.technical} />
          <QuestionList emoji="🤝" title="Behavioral Questions"  color="#f59e0b" items={result.behavioral} />
          <QuestionList emoji="🧩" title="Situational Questions" color="#22c55e" items={result.situational} />
          {result.preparation_tips?.length > 0 && (
            <div className="card" style={{ padding: '16px 20px' }}>
              <div style={{ fontWeight: 600, marginBottom: 10, color: '#3b82f6', fontSize: 14 }}>💡 Preparation Tips</div>
              <ul style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {result.preparation_tips.map((t, i) => <li key={i} style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.65 }}>{t}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
