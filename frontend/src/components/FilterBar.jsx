const STATUSES = ['Applied', 'Interview', 'Rejected', 'Offer'];

export default function FilterBar({ status, search, sort, onStatusChange, onSearchChange, onSortChange }) {
  return (
    <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
      <input
        type="text"
        placeholder="🔍  Search company or role…"
        value={search}
        onChange={e => onSearchChange(e.target.value)}
        style={{ flex: '1 1 200px', minWidth: 160 }}
      />
      <select value={status} onChange={e => onStatusChange(e.target.value)} style={{ flex: '0 1 150px' }}>
        <option value="">All Statuses</option>
        {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
      <select value={sort} onChange={e => onSortChange(e.target.value)} style={{ flex: '0 1 160px' }}>
        <option value="date-desc">Newest First</option>
        <option value="date-asc">Oldest First</option>
        <option value="status">Sort by Status</option>
        <option value="company">Sort by Company</option>
      </select>
    </div>
  );
}
