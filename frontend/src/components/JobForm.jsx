import { useState } from 'react';

const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

export default function JobForm({ initialData = {}, onSubmit, loading }) {
  const [company, setCompany] = useState(initialData.company || '');
  const [role, setRole] = useState(initialData.role || '');
  const [status, setStatus] = useState(initialData.status || 'Applied');
  const [date, setDate] = useState(
    initialData.date ? new Date(initialData.date).toISOString().split('T')[0] : ''
  );
  const [notes, setNotes] = useState(initialData.notes || '');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!company.trim()) return setError('Company name is required');
    if (!role.trim()) return setError('Role is required');
    setError('');
    onSubmit({ company: company.trim(), role: role.trim(), status, date, notes });
  };

  const field = { marginBottom: 20 };

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 8, padding: '10px 14px', marginBottom: 20, fontSize: 13 }}>
          {error}
        </div>
      )}
      <div style={field}>
        <label>Company *</label>
        <input value={company} onChange={e => setCompany(e.target.value)} placeholder="e.g. Google" />
      </div>
      <div style={field}>
        <label>Role *</label>
        <input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Frontend Engineer" />
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ ...field, flex: 1 }}>
          <label>Status</label>
          <select value={status} onChange={e => setStatus(e.target.value)}>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div style={{ ...field, flex: 1 }}>
          <label>Date Applied</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>
      </div>
      <div style={field}>
        <label>Notes</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="Referral, recruiter name, salary range…" />
      </div>
      <button type="submit" className="btn btn-primary" disabled={loading}
        style={{ padding: '11px 28px' }}>
        {loading ? 'Saving…' : 'Save Application'}
      </button>
    </form>
  );
}
