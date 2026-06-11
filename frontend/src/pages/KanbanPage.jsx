import { useEffect, useState } from 'react';
import { DndContext, closestCenter, DragOverlay, useDroppable, useDraggable } from '@dnd-kit/core';
import toast from 'react-hot-toast';
import api from '../api/axios';

const COLUMNS = ['Applied', 'Interview', 'Offer', 'Rejected'];
const STATUS_COLOR = {
  Applied:   '#3b82f6',
  Interview: '#f59e0b',
  Offer:     '#22c55e',
  Rejected:  '#ef4444',
};

function KanbanCard({ job, isDragging }) {
  const company = job.company ? job.company.replace(/\b\w/g, c => c.toUpperCase()) : '';
  return (
    <div style={{
      background: isDragging ? 'var(--bg3)' : 'var(--bg2)',
      border: `1px solid ${isDragging ? 'var(--accent)' : 'var(--border)'}`,
      borderRadius: 10, padding: '12px 14px', cursor: 'grab',
      opacity: isDragging ? 0.85 : 1,
      boxShadow: isDragging ? '0 8px 32px rgba(0,0,0,0.4)' : 'none',
      transition: 'border-color 0.15s',
    }}>
      <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', marginBottom: 2 }}>{company}</div>
      <div style={{ fontSize: 12, color: 'var(--text2)' }}>{job.role}</div>
      {job.date && (
        <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>
          {new Date(job.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </div>
      )}
    </div>
  );
}

function DraggableCard({ job }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: job._id });
  return (
    <div ref={setNodeRef} {...listeners} {...attributes}>
      <KanbanCard job={job} isDragging={isDragging} />
    </div>
  );
}

function DroppableColumn({ status, jobs }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div style={{ flex: '1 1 220px', minWidth: 200, maxWidth: 280 }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12,
        padding: '0 4px',
      }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: STATUS_COLOR[status] }} />
        <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)' }}>{status}</span>
        <span style={{
          marginLeft: 'auto', background: 'var(--bg3)', borderRadius: 10,
          padding: '1px 8px', fontSize: 11, color: 'var(--text2)',
        }}>{jobs.length}</span>
      </div>
      <div
        ref={setNodeRef}
        style={{
          minHeight: 120, padding: 8, borderRadius: 12,
          background: isOver ? 'rgba(99,102,241,0.06)' : 'var(--bg2)',
          border: `1px solid ${isOver ? 'var(--accent)' : 'var(--border)'}`,
          transition: 'all 0.15s',
          display: 'flex', flexDirection: 'column', gap: 8,
        }}
      >
        {jobs.map(job => <DraggableCard key={job._id} job={job} />)}
        {jobs.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text3)', fontSize: 12, padding: '16px 8px' }}>
            Drop here
          </div>
        )}
      </div>
    </div>
  );
}

export default function KanbanPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeJob, setActiveJob] = useState(null);

  useEffect(() => {
    api.get('/jobs')
      .then(res => setJobs(res.data))
      .catch(() => toast.error('Failed to load jobs'))
      .finally(() => setLoading(false));
  }, []);

  const byStatus = (s) => jobs.filter(j => j.status === s);

  const handleDragStart = ({ active }) => {
    setActiveJob(jobs.find(j => j._id === active.id) || null);
  };

  const handleDragEnd = async ({ active, over }) => {
    setActiveJob(null);
    if (!over) return;
    const newStatus = over.id;
    const job = jobs.find(j => j._id === active.id);
    if (!job || job.status === newStatus) return;

    // Optimistic update
    setJobs(prev => prev.map(j => j._id === active.id ? { ...j, status: newStatus } : j));
    try {
      await api.put(`/jobs/${active.id}`, { ...job, status: newStatus });
      toast.success(`Moved to ${newStatus}`);
    } catch {
      toast.error('Failed to update status');
      setJobs(prev => prev.map(j => j._id === active.id ? { ...j, status: job.status } : j));
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <span style={{ color: 'var(--text2)' }}>Loading board…</span>
    </div>
  );

  return (
    <main className="page">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Kanban Board</h1>
        <p style={{ color: 'var(--text2)', fontSize: 14 }}>Drag cards to update application status</p>
      </div>
      <DndContext collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 16, alignItems: 'flex-start' }}>
          {COLUMNS.map(col => (
            <DroppableColumn key={col} status={col} jobs={byStatus(col)} />
          ))}
        </div>
        <DragOverlay>
          {activeJob ? <KanbanCard job={activeJob} isDragging /> : null}
        </DragOverlay>
      </DndContext>
    </main>
  );
}
