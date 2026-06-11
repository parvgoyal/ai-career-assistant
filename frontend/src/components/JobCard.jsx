import { useState } from 'react';
import DeleteModal from './DeleteModal';

const STATUS_CONFIG = {
  Applied:   { color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  Interview: { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  Rejected:  { color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
  Offer:     { color: '#22c55e', bg: 'rgba(34,197,94,0.12)' },
};

function Avatar({ company }) {
  const letter = company ? company[0].toUpperCase() : '?';
  const colors = ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#22c55e','#3b82f6','#ef4444'];
  const idx = company ? company.charCodeAt(0) % colors.length : 0;
  return (
    <div style={{
      width: 44, height: 44, borderRadius: 10, flexShrink: 0,
      background: colors[idx], display: 'flex', alignItems: 'center',
      justifyContent: 'center', fontWeight: 700, fontSize: 18, color: '#fff',
    }}>
      {letter}
    </div>
  );
}

export default function JobCard({ job, onEdit, onDelete }) {
  const [showModal, setShowModal] = useState(false);
  const cfg = STATUS_CONFIG[job.status] || { color: '#94a3b8', bg: 'rgba(148,163,184,0.1)' };
  const company = job.company ? job.company.replace(/\b\w/g, c => c.toUpperCase()) : '';
  const dateStr = job.date ? new Date(job.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;

  return (
    <>
      {showModal && (
        <DeleteModal
          company={company}
          onConfirm={() => { setShowModal(false); onDelete(job._id); }}
          onCancel={() => setShowModal(false)}
        />
      )}
      <div style={{
        background: 'var(--bg2)', border: '1px solid var(--border)',
        borderRadius: 12, padding: '18px 20px', marginBottom: 10,
        display: 'flex', alignItems: 'center', gap: 16,
        transition: 'border-color 0.2s',
      }}
        onMouseEnter={e => e.currentTarget.style.borderColor = '#4a4f72'}
        onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
      >
        <Avatar company={company} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 600, fontSize: 15, color: 'var(--text)' }}>{company}</span>
            <span style={{
              background: cfg.bg, color: cfg.color, borderRadius: 20,
              padding: '2px 10px', fontSize: 12, fontWeight: 600,
            }}>{job.status}</span>
          </div>
          <div style={{ color: 'var(--text2)', fontSize: 13, marginTop: 2 }}>{job.role}</div>
          {(dateStr || job.notes) && (
            <div style={{ color: 'var(--text3)', fontSize: 12, marginTop: 4, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {dateStr && <span>📅 {dateStr}</span>}
              {job.notes && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 260 }}>📝 {job.notes}</span>}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <button className="btn btn-ghost" style={{ padding: '6px 14px', fontSize: 13 }} onClick={() => onEdit(job)}>Edit</button>
          <button
            className="btn btn-danger"
            style={{ padding: '6px 14px', fontSize: 13 }}
            onClick={() => setShowModal(true)}
          >Delete</button>
        </div>
      </div>
    </>
  );
}
