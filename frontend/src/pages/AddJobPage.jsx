import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';
import JobForm from '../components/JobForm';

export default function AddJobPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(!!editId);

  useEffect(() => {
    if (!editId) return;
    api.get('/jobs')
      .then(res => {
        const job = res.data.find(j => j._id === editId);
        if (job) setInitialData(job);
        else { toast.error('Job not found'); navigate('/'); }
      })
      .catch(() => toast.error('Failed to load job'))
      .finally(() => setFetching(false));
  }, [editId]);

  const handleSubmit = async (data) => {
    setLoading(true);
    try {
      if (editId) {
        await api.put(`/jobs/${editId}`, data);
        toast.success('Job updated!');
      } else {
        await api.post('/jobs', data);
        toast.success('Job added!');
      }
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save job');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <span style={{ color: 'var(--text2)' }}>Loading…</span>
    </div>
  );

  return (
    <main className="page" style={{ maxWidth: 620 }}>
      <div style={{ marginBottom: 24 }}>
        <Link to="/" style={{ color: 'var(--text2)', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
          ← Back to Dashboard
        </Link>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginTop: 12 }}>
          {editId ? 'Edit Application' : 'Add Application'}
        </h1>
      </div>
      <div className="card">
        <JobForm initialData={initialData || {}} onSubmit={handleSubmit} loading={loading} />
      </div>
    </main>
  );
}
