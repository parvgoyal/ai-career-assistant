const STATUSES = ['Applied', 'Interview', 'Rejected', 'Offer'];

/**
 * Returns jobs matching the given status, or all jobs if status is empty/null.
 */
export function filterByStatus(jobs, status) {
  if (!status) return jobs;
  return jobs.filter((j) => j.status === status);
}

/**
 * Returns jobs where company or role contains query (case-insensitive).
 * Returns all jobs if query is empty.
 */
export function searchJobs(jobs, query) {
  if (!query || !query.trim()) return jobs;
  const lower = query.toLowerCase();
  return jobs.filter(
    (j) =>
      j.company.toLowerCase().includes(lower) ||
      j.role.toLowerCase().includes(lower)
  );
}

/**
 * Returns { Applied, Interview, Rejected, Offer } counts for the job list.
 */
export function computeAnalytics(jobs) {
  const counts = { Applied: 0, Interview: 0, Rejected: 0, Offer: 0 };
  for (const job of jobs) {
    if (STATUSES.includes(job.status)) {
      counts[job.status]++;
    }
  }
  return counts;
}
