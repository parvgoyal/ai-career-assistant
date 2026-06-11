# Design Document: AI-Powered Job Application Tracker

## Overview

A full-stack web application for tracking job applications with integrated AI features. Users register/login via JWT auth, manage job entries through a React frontend backed by Express + MongoDB, and access an AI Tools page that proxies requests to the OpenAI API for resume analysis, job match scoring, and smart job summaries. The OpenAI API key lives exclusively on the backend.

---

## Architecture

```mermaid
graph TD
    Browser["React Frontend (Vite + React)"]
    API["Express REST API (Node.js)"]
    DB["MongoDB (Mongoose)"]
    OpenAI["OpenAI API"]

    Browser -->|HTTP/JSON + JWT| API
    API -->|Mongoose ODM| DB
    API -->|OpenAI SDK - server side only| OpenAI
```

**Deployment targets:**
- Frontend → Vercel (static build via `npm run build`)
- Backend → Render (Node web service)
- Database → MongoDB Atlas (free tier)

---

## Components and Interfaces

### Frontend Structure

```
frontend/
├── src/
│   ├── api/
│   │   └── axios.js          # axios instance with baseURL + auth header
│   ├── context/
│   │   └── AuthContext.jsx   # JWT state, login/logout/signup helpers
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── SignupPage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── AddJobPage.jsx
│   │   └── AIToolsPage.jsx
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── ProtectedRoute.jsx
│   │   ├── JobCard.jsx
│   │   ├── JobForm.jsx        # shared add/edit form
│   │   ├── FilterBar.jsx      # status filter + search input
│   │   ├── Analytics.jsx      # status count cards
│   │   └── ai/
│   │       ├── ResumeAnalyzer.jsx
│   │       ├── JobMatchScore.jsx
│   │       └── JobSummary.jsx
│   ├── utils/
│   │   └── filters.js         # pure filter/search/analytics functions
│   └── App.jsx
├── index.html
└── vite.config.js
```

### Backend Structure

```
backend/
├── src/
│   ├── models/
│   │   ├── User.js
│   │   └── Job.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── jobs.js
│   │   └── ai.js
│   ├── middleware/
│   │   └── auth.js            # JWT verification middleware
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── jobController.js
│   │   └── aiController.js
│   └── server.js
├── .env                       # never committed
└── package.json
```

### Backend API Routes

```
POST   /api/auth/signup          → register user, return JWT
POST   /api/auth/login           → verify credentials, return JWT

GET    /api/jobs                 → list all jobs for authenticated user
POST   /api/jobs                 → create job
PUT    /api/jobs/:id             → update job (owner only)
DELETE /api/jobs/:id             → delete job (owner only)

POST   /api/ai/resume-analysis   → analyze resume text (auth required)
POST   /api/ai/job-match         → compare resume + job description (auth required)
POST   /api/ai/job-summary       → summarize job description (auth required)
```

All `/api/jobs` and `/api/ai` routes require `Authorization: Bearer <token>` verified by `authMiddleware`.

### OpenAI Integration (backend only)

All three AI routes follow the same pattern:

```
1. Validate JWT (middleware)
2. Validate input fields (non-empty, max 10,000 chars each)
3. Build a structured prompt string
4. Call openai.chat.completions.create({ model: "gpt-3.5-turbo", ... })
5. Parse the response text
6. Return structured JSON to the frontend
```

Prompts are designed to return structured, parseable text (e.g. numbered lists) so the frontend can render them cleanly without complex parsing.

---

## Data Models

### User (Mongoose)

```js
{
  _id:       ObjectId,
  name:      String,           // optional display name
  email:     { type: String, required: true, unique: true },
  password:  { type: String, required: true, select: false }, // bcrypt hash; select:false excludes from queries
  createdAt: Date
}
```

### Job (Mongoose)

```js
{
  _id:       ObjectId,
  userId:    { type: ObjectId, ref: 'User', required: true }, // scopes jobs to owner
  company:   { type: String, required: true },
  role:      { type: String, required: true },
  status:    { type: String, enum: ['Applied','Interview','Rejected','Offer'], default: 'Applied' },
  date:      Date,
  notes:     String,
  createdAt: Date,
  updatedAt: Date
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property-Based Testing Overview

Property-based testing (PBT) validates software correctness by testing universal properties across many generated inputs.

**PBT Library:** [fast-check](https://github.com/dubzzz/fast-check)
**Test runner:** Jest
**Minimum iterations per property:** 100
**Test tag format:** `// Feature: job-application-tracker, Property N: <text>`

---

Property 1: Password never stored in plaintext
*For any* password string, after hashing with bcrypt, the resulting hash SHALL NOT equal the original plaintext, and `bcrypt.compare(plaintext, hash)` SHALL return true.
**Validates: Requirements 1.1, 12.3**

---

Property 2: JWT round trip — encode then decode recovers user ID
*For any* user ID string, signing a JWT token and then verifying and decoding it SHALL return the same user ID unchanged.
**Validates: Requirements 1.4, 2.1**

---

Property 3: Empty or whitespace credentials are always rejected
*For any* signup or login payload where email or password is an empty string or contains only whitespace, the Auth_Service SHALL return a 400 error and SHALL NOT create a user or issue a token.
**Validates: Requirements 1.3, 2.3**

---

Property 4: Jobs are always scoped to their owner
*For any* two distinct users, fetching jobs for user A SHALL never return jobs whose `userId` belongs to user B, regardless of how many jobs exist in the database.
**Validates: Requirements 2.4, 3.3, 7.1**

---

Property 5: Job creation associates job with authenticated user
*For any* authenticated user and any valid job payload, the created job's `userId` field SHALL equal the authenticated user's `_id`.
**Validates: Requirements 4.1**

---

Property 6: Missing required fields on job creation are rejected
*For any* job creation payload that omits `company` or `role`, the Job_Service SHALL return a 400 error and SHALL NOT persist the job.
**Validates: Requirements 4.2**

---

Property 7: Status defaults to "Applied" when omitted
*For any* job creation payload that does not include a `status` field, the resulting stored job's `status` field SHALL equal "Applied".
**Validates: Requirements 4.3**

---

Property 8: Edit preserves job ownership
*For any* job update operation on a valid job, the `userId` field on the returned updated job SHALL be identical to the `userId` field before the update.
**Validates: Requirements 5.1**

---

Property 9: Delete then lookup returns nothing
*For any* job that exists in the database, after it is deleted by its owner, looking up that job by ID SHALL return null or a 404 response.
**Validates: Requirements 6.1, 6.4**

---

Property 10: Status filter returns only matching jobs
*For any* array of jobs and any status value from {"Applied", "Interview", "Rejected", "Offer"}, the filter function SHALL return only jobs whose `status` equals that value, and SHALL return all jobs when the filter is empty/null.
**Validates: Requirements 8.1, 8.2**

---

Property 11: Search returns only jobs matching the query
*For any* array of jobs and any non-empty search string, the search function SHALL return only jobs where `company` or `role` contains the search string case-insensitively, and SHALL return all jobs when the search term is empty.
**Validates: Requirements 9.1, 9.2**

---

Property 12: Combined filter and search is a subset of each individual operation
*For any* array of jobs, status filter value, and search term, applying both simultaneously SHALL return a subset of status-only results AND a subset of search-only results.
**Validates: Requirements 9.3**

---

Property 13: Analytics counts are consistent with the job list
*For any* array of jobs, the analytics function SHALL return per-status counts such that the count for each status equals the number of jobs with that status, and the sum of all counts equals the total number of jobs.
**Validates: Requirements 10.1, 10.2, 10.3**

---

Property 14: AI routes reject empty input without calling OpenAI
*For any* AI route request where any required text field is empty or exceeds 10,000 characters, the AI_Service SHALL return a 400 error and SHALL NOT make a call to the OpenAI API.
**Validates: Requirements 13.3, 14.3, 15.3, 16.3**

---

## Error Handling

| Scenario | HTTP Status | Response shape |
|---|---|---|
| Missing/invalid JWT | 401 | `{ error: "Unauthorized" }` |
| Wrong credentials | 401 | `{ error: "Invalid email or password" }` |
| Validation failure | 400 | `{ error: "<field> is required" }` |
| Resource not found | 404 | `{ error: "Job not found" }` |
| Ownership mismatch | 403 | `{ error: "Forbidden" }` |
| OpenAI API error | 502 | `{ error: "AI service unavailable, please try again" }` |
| Input too long | 400 | `{ error: "Input exceeds maximum length of 10,000 characters" }` |
| Unhandled server error | 500 | `{ error: "Internal server error" }` |

A global Express error handler catches unhandled errors. Passwords use `select: false` in Mongoose and are never returned. The OpenAI API key is read from `process.env.OPENAI_API_KEY` and never returned in any response.

---

## Environment Variables

```bash
# backend/.env
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/jobtracker
JWT_SECRET=your_jwt_secret_here
OPENAI_API_KEY=sk-...
PORT=5000

# frontend/.env
VITE_API_URL=http://localhost:5000/api
```

---

## Testing Strategy

### Dual Testing Approach

**Unit tests** cover:
- Auth route examples (signup, login, duplicate email, wrong password)
- Job CRUD route examples (create, read, update, delete, ownership checks)
- AI route validation examples (empty input, over-length input)
- Middleware behavior (missing token, expired token)

**Property-based tests** cover:
- Properties 1–14 listed above
- Run with `fast-check`, minimum 100 iterations each
- Pure utility functions (bcrypt helpers, JWT helpers, filter/search/analytics) are tested without mocking

### Test Configuration

```js
// jest.config.js
module.exports = {
  testEnvironment: 'node',
  // fast-check uses FC_NUM_RUNS env var or defaults to 100
};
```

### Frontend Testing

- `@testing-library/react` + `jest` for component unit tests
- `fast-check` for pure filter/search/analytics functions in `utils/filters.js`

### Backend Testing

- `jest` + `supertest` for API route integration tests
- `fast-check` for property tests on pure utility functions

### Sample Test Data

```js
// Sample jobs for local development / seeding
const sampleJobs = [
  { company: "Acme Corp",    role: "Frontend Developer",  status: "Applied",   date: "2024-01-15", notes: "Applied via LinkedIn" },
  { company: "TechCo",       role: "Full Stack Engineer", status: "Interview", date: "2024-01-20", notes: "Phone screen scheduled" },
  { company: "StartupXYZ",   role: "React Developer",     status: "Rejected",  date: "2024-01-10", notes: "No feedback given" },
  { company: "BigBank",      role: "Software Engineer",   status: "Offer",     date: "2024-01-25", notes: "Offer: $120k + equity" },
  { company: "DesignHouse",  role: "UI Engineer",         status: "Applied",   date: "2024-01-28", notes: "" }
];
```
