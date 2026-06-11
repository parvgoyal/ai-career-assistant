// Feature: job-application-tracker
// Property 10: Status filter returns only matching jobs
// Property 11: Search returns only jobs matching the query
// Property 12: Combined filter and search is a subset of each individual operation
// Property 13: Analytics counts are consistent with the job list

const fc = require('fast-check');
const { filterByStatus, searchJobs, computeAnalytics } = require('../utils/filters');

const STATUSES = ['Applied', 'Interview', 'Rejected', 'Offer'];

// Arbitrary for a single job
const jobArb = fc.record({
  company: fc.string({ minLength: 1, maxLength: 30 }),
  role: fc.string({ minLength: 1, maxLength: 30 }),
  status: fc.constantFrom(...STATUSES),
});

const jobsArb = fc.array(jobArb, { minLength: 0, maxLength: 20 });

// ── Property 10: Status filter ────────────────────────────────────────────────
describe('Property 10: Status filter returns only matching jobs', () => {
  test('filtered results all have matching status', () => {
    fc.assert(
      fc.property(jobsArb, fc.constantFrom(...STATUSES), (jobs, status) => {
        const result = filterByStatus(jobs, status);
        expect(result.every(j => j.status === status)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  test('empty/null status returns all jobs', () => {
    fc.assert(
      fc.property(jobsArb, (jobs) => {
        expect(filterByStatus(jobs, '')).toEqual(jobs);
        expect(filterByStatus(jobs, null)).toEqual(jobs);
      }),
      { numRuns: 100 }
    );
  });
});

// ── Property 11: Search returns only matching jobs ────────────────────────────
describe('Property 11: Search returns only jobs matching the query', () => {
  test('search results all contain query in company or role (case-insensitive)', () => {
    fc.assert(
      fc.property(
        jobsArb,
        fc.string({ minLength: 1, maxLength: 10 }).filter(s => s.trim().length > 0),
        (jobs, query) => {
          const result = searchJobs(jobs, query);
          const lower = query.toLowerCase();
          expect(
            result.every(
              j =>
                j.company.toLowerCase().includes(lower) ||
                j.role.toLowerCase().includes(lower)
            )
          ).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('empty query returns all jobs', () => {
    fc.assert(
      fc.property(jobsArb, (jobs) => {
        expect(searchJobs(jobs, '')).toEqual(jobs);
        expect(searchJobs(jobs, '   ')).toEqual(jobs);
      }),
      { numRuns: 100 }
    );
  });
});

// ── Property 12: Combined filter + search is a subset ────────────────────────
describe('Property 12: Combined filter and search is a subset of each individual operation', () => {
  test('combined result is subset of status-only and search-only results', () => {
    fc.assert(
      fc.property(
        jobsArb,
        fc.constantFrom(...STATUSES),
        fc.string({ minLength: 1, maxLength: 10 }),
        (jobs, status, query) => {
          const statusOnly = filterByStatus(jobs, status);
          const searchOnly = searchJobs(jobs, query);
          const combined = searchJobs(filterByStatus(jobs, status), query);

          // combined must be subset of statusOnly
          combined.forEach(j => expect(statusOnly).toContainEqual(j));
          // combined must be subset of searchOnly
          combined.forEach(j => expect(searchOnly).toContainEqual(j));
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Property 13: Analytics consistency ───────────────────────────────────────
describe('Property 13: Analytics counts are consistent with the job list', () => {
  test('per-status counts match actual job counts and sum equals total', () => {
    fc.assert(
      fc.property(jobsArb, (jobs) => {
        const analytics = computeAnalytics(jobs);

        // Each status count matches actual count
        STATUSES.forEach(status => {
          expect(analytics[status]).toBe(jobs.filter(j => j.status === status).length);
        });

        // Sum equals total
        const total = Object.values(analytics).reduce((a, b) => a + b, 0);
        expect(total).toBe(jobs.length);
      }),
      { numRuns: 100 }
    );
  });
});
