import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import api from '../../api/axios';

const TREND_CONFIG = {
  improving:          { color: '#22c55e', label: '↑ Improving', emoji: '📈' },
  declining:          { color: '#ef4444', label: '↓ Declining', emoji: '📉' },
  stable:             { color: '#f59e0b', label: '→ Stable',    emoji: '➡️' },
  insufficient_data:  { color: '#64748b', label: 'Need more data', emoji: '📊' },
};

export default function ScoreHistory() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/ai/score-history')
      .then(res => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ color: 'var(--text3)', fontSize: 13 }}>Loading score history…</div>;
  if (!data?.resume_history?.length) return (
    <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text3)' }}>
      <div style={{ fontSize: 32, marginBottom: 8 }}>📊</div>
      <div style={{ fontSize: 14 }}>Analyze your resume to start tracking progress</div>
    </div>
  );

  const chartData = [...data.resume_history]
    .reverse()
    .map((h, i) => ({
      attempt: `#${i + 1}`,
      score: h.score,
      date: new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    }));

  const trend = data.resume_trend;
  const trendCfg = TREND_CONFIG[trend] || TREND_CONFIG.insufficient_data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: '1 1 130px', padding: '16px 18px', textAlign: 'center' }}>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--accent)' }}>{data.latest_resume_score ?? '—'}</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>Latest Score</div>
        </div>
        <div className="card" style={{ flex: '1 1 130px', padding: '16px 18px', textAlign: 'center' }}>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#22c55e' }}>{data.best_resume_score ?? '—'}</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>Best Score</div>
        </div>
        <div className="card" style={{ flex: '1 1 130px', padding: '16px 18px', textAlign: 'center' }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: trendCfg.color }}>{trendCfg.emoji}</div>
          <div style={{ fontSize: 12, color: trendCfg.color, marginTop: 2, fontWeight: 600 }}>{trendCfg.label}</div>
        </div>
        <div className="card" style={{ flex: '1 1 130px', padding: '16px 18px', textAlign: 'center' }}>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text2)' }}>{data.resume_history.length}</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>Analyses Run</div>
        </div>
      </div>

      {chartData.length >= 2 && (
        <div className="card" style={{ padding: '20px 24px' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 12 }}>Resume Score Over Time</div>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3148" />
              <XAxis dataKey="attempt" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#1a1d27', border: '1px solid #2e3148', borderRadius: 8, fontSize: 12 }}
                formatter={(val) => [`${val}/100`, 'Score']}
                labelFormatter={(label) => {
                  const item = chartData.find(d => d.attempt === label);
                  return item ? item.date : label;
                }}
              />
              <ReferenceLine y={70} stroke="#22c55e" strokeDasharray="4 4" label={{ value: 'Target: 70', fill: '#22c55e', fontSize: 10 }} />
              <Line type="monotone" dataKey="score" stroke="var(--accent)" strokeWidth={2} dot={{ fill: 'var(--accent)', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
