import { PieChart, Pie, Cell, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend } from 'recharts';

const STATUS_CONFIG = {
  Applied:   { color: '#3b82f6' },
  Interview: { color: '#f59e0b' },
  Rejected:  { color: '#ef4444' },
  Offer:     { color: '#22c55e' },
};

function StatCard({ label, value, color, sub }) {
  return (
    <div className="card" style={{ flex: '1 1 140px', padding: '18px 20px' }}>
      <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 2 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function buildLineData(jobs) {
  const map = {};
  jobs.forEach(j => {
    const d = j.createdAt ? j.createdAt.split('T')[0] : (j.date ? j.date.split('T')[0] : null);
    if (d) map[d] = (map[d] || 0) + 1;
  });
  return Object.entries(map).sort(([a],[b]) => a.localeCompare(b)).map(([date, count]) => ({ date: date.slice(5), count }));
}

export default function Analytics({ jobs, counts }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const successRate = total > 0 ? Math.round(((counts.Offer || 0) / total) * 100) : 0;
  const interviewRate = total > 0 ? Math.round(((counts.Interview || 0) + (counts.Offer || 0)) / total * 100) : 0;

  const pieData = Object.entries(counts)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }));

  const lineData = buildLineData(jobs);

  return (
    <div style={{ marginBottom: 32 }}>
      {/* Stat cards */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
        {Object.entries(counts).map(([status, count]) => (
          <StatCard key={status} label={status} value={count} color={STATUS_CONFIG[status]?.color} />
        ))}
        <StatCard label="Success Rate" value={`${successRate}%`} color="#22c55e" sub="Offers / Total" />
        <StatCard label="Interview Rate" value={`${interviewRate}%`} color="#f59e0b" sub="Interviews+Offers / Total" />
      </div>

      {/* Charts */}
      {total > 0 && (
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div className="card" style={{ flex: '1 1 260px', padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 12 }}>Status Breakdown</div>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_CONFIG[entry.name]?.color || '#6366f1'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1a1d27', border: '1px solid #2e3148', borderRadius: 8 }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
                <Legend formatter={v => <span style={{ color: 'var(--text2)', fontSize: 12 }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {lineData.length > 1 && (
            <div className="card" style={{ flex: '2 1 320px', padding: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 12 }}>Applications Over Time</div>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={lineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2e3148" />
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#1a1d27', border: '1px solid #2e3148', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={{ fill: '#6366f1', r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
