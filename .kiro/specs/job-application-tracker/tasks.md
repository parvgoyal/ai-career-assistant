# Implementation Plan: AI-Powered Job Application Tracker

## Overview

Incremental implementation starting with project scaffolding, then backend (auth → jobs → AI), then frontend (auth → dashboard → AI tools), wiring everything together at each step.

## Tasks

- [x] 1. Scaffold project structure
  - Create `frontend/` (Vite + React) and `backend/` (Node/Express) directories
  - Install backend dependencies: `express mongoose bcryptjs jsonwebtoken dotenv cors openai`
  - Install frontend dependencies: `react-router-dom axios`
  - Install dev/test dependencies in both: `jest fast-check @testing-library/react supertest`
  - Create `backend/.env` with `MONGO_URI`, `JWT_SECRET`, `OPENAI_API_KEY`, `PORT`
  - Create `frontend/.env` with `VITE_API_URL`
  - _Requirements: all_

- [x] 2. Backend — data models and database connection
  - [x] 2.1 Create `backend/src/models/User.js` with email (unique, required), password (`select: false`, required), name (optional), createdAt
  - [x] 2.2 Create `backend/src/models/Job.js` with userId (ref User, required), company (required), role (required), status (enum, default "Applied"), date, notes, timestamps
  - [x] 2.3 Create `backend/src/server.js` with Express app setup, mongoose connection, CORS, JSON body parser, route mounting, and global error handler
  - _Requirements: 1.1, 4.1, 4.3, 12.3_

- [x] 3. Backend — authentication routes
  - [x] 3.1 Create `backend/src/middleware/auth.js` — verify `Authorization: Bearer <token>`, attach `req.user`, return 401 on failure
  - [x] 3.2 Create `backend/src/controllers/authController.js` with `signup` (hash password with bcrypt, save user, return JWT) and `login` (verify password, return JWT)
  - [x] 3.3 Create `backend/src/routes/auth.js` wiring POST `/signup` and POST `/login`
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 12.3_

  - [-]* 3.4 Write property test: Password never stored in plaintext
    - **Property 1: Password never stored in plaintext**
    - **Validates: Requirements 1.1, 12.3**

  - [ ]* 3.5 Write property test: JWT round trip
    - **Property 2: JWT round trip — encode then decode recovers user ID**
    - **Validates: Requirements 1.4, 2.1**

  - [ ]* 3.6 Write property test: Empty/whitespace credentials rejected
    - **Property 3: Empty or whitespace credentials are always rejected**
    - **Validates: Requirements 1.3, 2.3**

  - [x]* 3.7 Write unit tests for auth routes (signup success, duplicate email, wrong password, missing fields)
    - _Requirements: 1.2, 2.2_

- [x] 4. Checkpoint — auth tests pass
  - Ensure all auth tests pass. Ask the user if questions arise.

- [x] 5. Backend — job CRUD routes
  - [x] 5.1 Create `backend/src/controllers/jobController.js` with `getJobs` (filter by userId), `createJob` (attach userId), `updateJob` (verify ownership), `deleteJob` (verify ownership)
  - [x] 5.2 Create `backend/src/routes/jobs.js` wiring GET `/`, POST `/`, PUT `/:id`, DELETE `/:id`, all protected by `authMiddleware`
  - _Requirements: 4.1, 4.2, 4.3, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 7.1, 12.1, 12.2_

  - [x]* 5.3 Write property test: Job creation scoped to owner
    - **Property 5: Job creation associates job with authenticated user**
    - **Validates: Requirements 4.1**

  - [x]* 5.4 Write property test: Status defaults to "Applied"
    - **Property 7: Status defaults to "Applied" when omitted**
    - **Validates: Requirements 4.3**

  - [x]* 5.5 Write property test: Missing required fields rejected
    - **Property 6: Missing required fields on job creation are rejected**
    - **Validates: Requirements 4.2**

  - [x]* 5.6 Write property test: Edit preserves ownership
    - **Property 8: Edit preserves job ownership**
    - **Validates: Requirements 5.1**

  - [x]* 5.7 Write property test: Delete then lookup returns nothing
    - **Property 9: Delete then lookup returns nothing**
    - **Validates: Requirements 6.1, 6.4**

  - [x]* 5.8 Write property test: Jobs scoped to owner
    - **Property 4: Jobs are always scoped to their owner**
    - **Validates: Requirements 2.4, 3.3, 7.1**

  - [x]* 5.9 Write unit tests for job routes (403 on wrong owner, 404 on bad ID)
    - _Requirements: 5.2, 5.3, 6.2, 6.3_

- [x] 6. Checkpoint — job CRUD tests pass
  - Ensure all job tests pass. Ask the user if questions arise.

- [-] 7. Backend — AI routes
  - [ ] 7.1 Create `backend/src/controllers/aiController.js` with three handlers:
    - `analyzeResume`: validate resume text, build prompt, call OpenAI, return `{ suggestions, missingKeywords }`
    - `jobMatch`: validate resume + jobDescription, call OpenAI, return `{ matchPercentage, suggestions }`
    - `jobSummary`: validate jobDescription, call OpenAI, return `{ summary, keyRequirements }`
    - Each handler reads `OPENAI_API_KEY` from env only; enforces 10,000 char max; returns 502 on OpenAI error
  - [ ] 7.2 Create `backend/src/routes/ai.js` wiring POST `/resume-analysis`, `/job-match`, `/job-summary`, all protected by `authMiddleware`
  - _Requirements: 13.1, 13.3, 13.4, 14.1, 14.3, 14.4, 15.1, 15.3, 15.4, 16.1, 16.2, 16.3_

  - [x]* 7.3 Write property test: AI routes reject empty/over-length input
    - **Property 14: AI routes reject empty input without calling OpenAI**
    - **Validates: Requirements 13.3, 14.3, 15.3, 16.3**

  - [x]* 7.4 Write unit tests for AI routes (401 without token, 400 on empty input, 400 on over-length input)
    - _Requirements: 16.2, 16.3_

- [x] 8. Checkpoint — all backend tests pass
  - Ensure all backend tests pass. Ask the user if questions arise.

- [-] 9. Frontend — project setup and auth context
  - [ ] 9.1 Configure `frontend/src/api/axios.js` — axios instance with `baseURL: import.meta.env.VITE_API_URL` and request interceptor that attaches `Authorization: Bearer <token>` from localStorage
  - [ ] 9.2 Create `frontend/src/context/AuthContext.jsx` — store `{ user, token }` in state + localStorage; expose `login()`, `logout()`, `signup()` functions
  - [ ] 9.3 Create `frontend/src/components/ProtectedRoute.jsx` — redirect to `/login` if no token
  - [ ] 9.4 Set up `frontend/src/App.jsx` with React Router routes: `/login`, `/signup`, `/` (Dashboard), `/add-job`, `/ai-tools`, all job/AI routes wrapped in `ProtectedRoute`
  - _Requirements: 2.4, 3.1, 3.2_

- [-] 10. Frontend — auth pages
  - [ ] 10.1 Create `frontend/src/pages/LoginPage.jsx` with email + password form; call `/auth/login`; store token via AuthContext; redirect to dashboard on success; display error message on failure
  - [ ] 10.2 Create `frontend/src/pages/SignupPage.jsx` with name + email + password form; call `/auth/signup`; store token; redirect to dashboard
  - [ ] 10.3 Create `frontend/src/components/Navbar.jsx` with app name, nav links (Dashboard, AI Tools), and logout button
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3_

- [-] 11. Frontend — pure filter/search/analytics utilities
  - [ ] 11.1 Create `frontend/src/utils/filters.js` with three pure functions:
    - `filterByStatus(jobs, status)` — returns jobs matching status, or all if status is empty
    - `searchJobs(jobs, query)` — case-insensitive match on company or role
    - `computeAnalytics(jobs)` — returns `{ Applied, Interview, Rejected, Offer }` counts
  - _Requirements: 8.1, 8.2, 9.1, 9.2, 9.3, 10.1, 10.2, 10.3_

  - [x]* 11.2 Write property test: Status filter correctness
    - **Property 10: Status filter returns only matching jobs**
    - **Validates: Requirements 8.1, 8.2**

  - [x]* 11.3 Write property test: Search correctness
    - **Property 11: Search returns only jobs matching the query**
    - **Validates: Requirements 9.1, 9.2**

  - [x]* 11.4 Write property test: Combined filter + search subset
    - **Property 12: Combined filter and search is a subset of each individual operation**
    - **Validates: Requirements 9.3**

  - [x]* 11.5 Write property test: Analytics consistency
    - **Property 13: Analytics counts are consistent with the job list**
    - **Validates: Requirements 10.1, 10.2, 10.3**

- [-] 12. Frontend — Dashboard page
  - [ ] 12.1 Create `frontend/src/components/Analytics.jsx` — display four colored stat cards (Applied, Interview, Rejected, Offer) using counts from `computeAnalytics()`
  - [ ] 12.2 Create `frontend/src/components/FilterBar.jsx` — status dropdown + search text input; calls parent callbacks on change
  - [ ] 12.3 Create `frontend/src/components/JobCard.jsx` — display company, role, status (with color badge), date, notes; Edit and Delete buttons
  - [ ] 12.4 Create `frontend/src/pages/DashboardPage.jsx` — fetch all jobs on mount; manage `jobs` state; apply `filterByStatus` + `searchJobs` to derive displayed list; handle edit (inline or navigate) and delete; show empty state when no jobs
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 8.1, 8.2, 8.3, 9.1, 9.2, 9.3, 10.1, 10.2, 10.3, 11.1_

- [-] 13. Frontend — Add/Edit job page
  - [ ] 13.1 Create `frontend/src/components/JobForm.jsx` — form with company, role, status (select), date, notes fields; used for both add and edit; validates company + role non-empty before submit
  - [ ] 13.2 Create `frontend/src/pages/AddJobPage.jsx` — renders JobForm, calls POST `/jobs`, redirects to dashboard on success
  - [ ] 13.3 Wire edit flow: clicking Edit on a JobCard navigates to `/add-job?edit=<id>` (or opens a modal); AddJobPage pre-fills form from job data and calls PUT `/jobs/:id`
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 5.1, 6.1, 6.4_

- [x] 14. Checkpoint — Dashboard and job management working end-to-end
  - Ensure all filter/analytics utility tests pass and manual flow works. Ask the user if questions arise.

- [-] 15. Frontend — AI Tools page
  - [ ] 15.1 Create `frontend/src/components/ai/ResumeAnalyzer.jsx` — textarea for resume text; submit button; displays returned `suggestions` and `missingKeywords` in labeled sections; shows loading state and error message
  - [ ] 15.2 Create `frontend/src/components/ai/JobMatchScore.jsx` — two textareas (resume, job description); submit button; displays `matchPercentage` prominently and `suggestions` as a list; shows loading state and error
  - [ ] 15.3 Create `frontend/src/components/ai/JobSummary.jsx` — textarea for job description; submit button; displays `summary` paragraph and `keyRequirements` list; shows loading state and error
  - [ ] 15.4 Create `frontend/src/pages/AIToolsPage.jsx` — tabbed or sectioned layout containing all three AI components
  - _Requirements: 13.1, 13.2, 14.1, 14.2, 15.1, 15.2_

- [-] 16. Final wiring and deployment prep
  - [ ] 16.1 Add `"start": "node src/server.js"` and `"build"` scripts; add `engines: { "node": ">=18" }` to `backend/package.json` for Render compatibility
  - [ ] 16.2 Add `vercel.json` to frontend (if needed) and ensure `vite.config.js` sets correct `base` URL
  - [ ] 16.3 Add a `README.md` at the repo root with: local setup steps, `.env` example for both frontend and backend, sample test data, and deployment instructions for Vercel + Render
  - _Requirements: all_

- [x] 17. Final checkpoint — all tests pass
  - Run all backend and frontend tests. Ensure all tests pass. Ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests use `fast-check` with a minimum of 100 iterations each
- Unit tests use `jest` + `supertest` (backend) and `@testing-library/react` (frontend)
- The OpenAI API key is **never** sent to the frontend under any circumstances
- Status color mapping: Applied = blue, Interview = yellow, Rejected = red, Offer = green
