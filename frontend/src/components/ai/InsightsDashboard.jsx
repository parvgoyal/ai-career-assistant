import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../../api/axios';

const INSIGHT_COLORS = { info: '#3b82f6', warning: '#f59e0b', success: '#22c55e', error: '#ef4444' };
const INSIGHT_ICONS  = { info: 'ℹ️', warning: '⚠️', success: '✅', error: '❌' };
const STATUS_COLORS  = { Applied: '#3b82f6', Interview: '#f59e0b', Offer: '#22c55e', Rejected: '#ef4444' };

function MetricCard({ label, value, color, sub }) {
  return (
    <div className="card" style={{ flex: '1 1 130px', padding: '16px 18px', textAlign: 'center' }}>
      <div style={{ fontSize: 28, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

export default function InsightsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/ai/analytics')
      .then(res => setData(res.data))
      .catch(() => setError('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>Loading analytics…</div>
  );
  if (error) return (
    <div style={{ color: '#ef4444', padding: 16, fontSize: 13 }}>❌ {error}</div>
  );
  if (!data || data.total === 0) return (
    <div style={{ textAlign: 'center', padding: '48px 24px' }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>📊</div>
      <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>No data yet</div>
      <div style={{ color: 'var(--text2)', fontSize: 14 }}>
        Add job applications to start seeing real data-driven insights about your job search.
      </div>
    </div>
  );

  // Status distribution bar chart data
  const statusData = Object.entries(data.status_distribution || {}).map(([status, count]) => ({ status, count }));

  // Role conversion chart
  const roleData = (data.role_conversion || []).slice(0, 5).map(r => ({
    role: r.role,
    applied: r.total,
    interviewed: Math.round(r.total * r.interview_rate / 100),
  }));

  // Timeline chart
  const timelineData = (data.timeline || []).slice(-8);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>📊 Job Search Analytics</div>
        <div style={{ fontSize: 13, color: 'var(--text3)' }}>
          Computed from your {data.total} tracked applications — no AI, pure data.
        </div>
      </div>

      {/* Key metrics */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <MetricCard label="Total Applied"     value={data.total}                    color="var(--text)"  />
        <MetricCard label="Interview Rate"    value={`${data.interview_rate}%`}     color="#f59e0b" sub="industry avg: 15–25%" />
        <MetricCard label="Offer Rate"        value={`${data.offer_rate}%`}         color="#22c55e" sub="of interviews" />
        <MetricCard label="Rejection Rate"    value={`${data.rejection_rate}%`}     color="#ef4444" />
      </div>

      {/* AI-generated insights from real data */}
      {data.insights?.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)' }}>💡 Data-Driven Insights</div>
          {data.insights.map((insight, i) => (
            <div key={i} style={{
              padding: '10px 14px', borderRadius: 8, fontSize: 13, lineHeight: 1.6,
              background: `${INSIGHT_COLORS[insight.type]}18`,
              border: `1px solid ${INSIGHT_COLORS[insight.type]}44`,
              color: 'var(--text)',
            }}>
              {INSIGHT_ICONS[insight.type]} {insight.message}
            </div>
          ))}
        </div>
      )}

      {/* Status breakdown */}
      {statusData.length > 0 && (
        <div className="card" style={{ padding: '20px 24px' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 14 }}>
            Application Status Distribution
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {statusData.map(({ status, count }) => (
              <div key={status} style={{
                flex: '1 1 80px', textAlign: 'center', padding: '12px 8px',
                background: `${STATUS_COLORS[status]}18`, borderRadius: 8,
                border: `1px solid ${STATUS_COLORS[status]}44`,
              }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: STATUS_COLORS[status] }}>{count}</div>
                <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 2 }}>{status}</div>
              </div>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={statusData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3148" />
              <XAxis dataKey="status" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#1a1d27', border: '1px solid #2e3148', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {statusData.map(({ status }) => (
                  <Cell key={status} fill={STATUS_COLORS[status] || '#6366f1'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Role conversion funnel */}
      {roleData.length > 0 && (
        <div className="card" style={{ padding: '20px 24px' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 14 }}>
            Interview Rate by Role Category
          </div>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={roleData} layout="vertical" margin={{ left: 20, right: 20, top: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3148" />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} allowDecimals={false} />
              <YAxis type="category" dataKey="role" tick={{ fill: '#94a3b8', fontSize: 11 }} width={70} />
              <Tooltip contentStyle={{ background: '#1a1d27', border: '1px solid #2e3148', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="applied"    name="Applied"    fill="#3b82f633" radius={[0, 2, 2, 0]} />
              <Bar dataKey="interviewed" name="Interviewed" fill="#f59e0b"  radius={[0, 2, 2, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Application timeline */}
      {timelineData.length > 1 && (
        <div className="card" style={{ padding: '20px 24px' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 14 }}>
            Applications Over Time
          </div>
          <ResponsiveContainer width="100%" height={110}>
            <BarChart data={timelineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3148" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#1a1d27', border: '1px solid #2e3148', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" name="Applications" fill="var(--accent)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Role conversion detail table */}
      {data.role_conversion?.length > 0 && (
        <div className="card" style={{ padding: '20px 24px' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 14 }}>
            Conversion Rates by Role (real computed data)
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr>
                  {['Role', 'Applied', 'Interview Rate', 'Offer Rate'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '8px 12px', color: 'var(--text3)', fontWeight: 600, fontSize: 11, borderBottom: '1px solid var(--border)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.role_conversion.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px 12px', color: 'var(--text)', fontWeight: 500 }}>{r.role}</td>
                    <td style={{ padding: '10px 12px', color: 'var(--text2)' }}>{r.total}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ color: r.interview_rate >= 15 ? '#22c55e' : r.interview_rate > 0 ? '#f59e0b' : '#ef4444', fontWeight: 600 }}>
                        {r.interview_rate}%
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ color: r.offer_rate > 0 ? '#22c55e' : 'var(--text3)', fontWeight: 600 }}>
                        {r.offer_rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
