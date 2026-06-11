import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';
import Analytics from '../components/Analytics';
import FilterBar from '../components/FilterBar';
import JobCard from '../components/JobCard';
import { filterByStatus, searchJobs, computeAnalytics } from '../utils/filters';

const PAGE_SIZE = 8;

const STATUS_ORDER = { Applied: 0, Interview: 1, Offer: 2, Rejected: 3 };

function sortJobs(jobs, sort) {
  const arr = [...jobs];
  if (sort === 'date-desc') return arr.sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0));
  if (sort === 'date-asc')  return arr.sort((a, b) => new Date(a.createdAt || a.date || 0) - new Date(b.createdAt || b.date || 0));
  if (sort === 'status')    return arr.sort((a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9));
  if (sort === 'company')   return arr.sort((a, b) => a.company.localeCompare(b.company));
  return arr;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('date-desc');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get('/jobs')
      .then(res => setJobs(res.data))
      .catch(() => toast.error('Failed to load jobs'))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/jobs/${id}`);
      setJobs(prev => prev.filter(j => j._id !== id));
      toast.success('Job deleted');
    } catch {
      toast.error('Failed to delete job');
    }
  };

  const handleEdit = (job) => navigate(`/add-job?edit=${job._id}`);

  const filtered = sortJobs(searchJobs(filterByStatus(jobs, status), search), sort);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const analytics = computeAnalytics(jobs);

  // reset page when filters change
  useEffect(() => setPage(1), [status, search, sort]);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <div style={{ color: 'var(--text2)' }}>Loading your jobs…</div>
    </div>
  );

  return (
    <main className="page">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>My Applications</h1>
          <p style={{ color: 'var(--text2)', fontSize: 14 }}>{jobs.length} total applications tracked</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/add-job')}>
          + Add Job
        </button>
      </div>

      <Analytics jobs={jobs} counts={analytics} />

      <FilterBar
        status={status} search={search} sort={sort}
        onStatusChange={setStatus} onSearchChange={setSearch} onSortChange={setSort}
      />

      {/* Job list */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 24px' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
          <h3 style={{ marginBottom: 8, fontSize: 18 }}>No applications found</h3>
          <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 24 }}>
            {jobs.length === 0
              ? 'Start tracking your job search by adding your first application.'
              : 'Try adjusting your filters or search term.'}
          </p>
          {jobs.length === 0 && (
            <button className="btn btn-primary" onClick={() => navigate('/add-job')}>
              + Add Your First Job
            </button>
          )}
        </div>
      ) : (
        <>
          {paginated.map(job => (
            <JobCard key={job._id} job={job} onEdit={handleEdit} onDelete={handleDelete} />
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 24 }}>
              <button className="btn btn-ghost" disabled={page === 1} onClick={() => setPage(p => p - 1)}
                style={{ padding: '6px 14px' }}>← Prev</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)}
                  className="btn"
                  style={{
                    padding: '6px 12px', fontSize: 13,
                    background: p === page ? 'var(--accent)' : 'transparent',
                    color: p === page ? '#fff' : 'var(--text2)',
                    border: p === page ? 'none' : '1px solid var(--border)',
                  }}>
                  {p}
                </button>
              ))}
              <button className="btn btn-ghost" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}
                style={{ padding: '6px 14px' }}>Next →</button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
