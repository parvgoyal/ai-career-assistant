# Requirements Document

## Introduction

A full-stack AI-powered Job Application Tracker web app that allows users to sign up, log in, and manage their job applications. Users can add, edit, delete, filter, and search job applications with a clean, responsive UI. The app includes a dashboard with analytics and an AI Tools page powered by the OpenAI API for resume analysis, job match scoring, and smart job summaries. Built with React, Node.js/Express, and MongoDB.

## Glossary

- **User**: A registered person who logs in and manages their job applications
- **Job**: A job application entry with company, role, status, date, and notes
- **Status**: One of four states for a job: Applied, Interview, Rejected, Offer
- **Auth_Service**: The backend service handling user registration and authentication
- **Job_Service**: The backend service handling CRUD operations for job applications
- **AI_Service**: The backend service that proxies requests to the OpenAI API
- **JWT**: JSON Web Token used for stateless authentication
- **Dashboard**: The main page displaying all job applications with filters and analytics
- **AI_Tools_Page**: The frontend page where users interact with resume analysis, job match, and job summary features
- **Resume**: Plain text content of a user's resume, pasted directly into a form field
- **Job_Description**: Plain text content of a job posting, pasted directly into a form field

## Requirements

### Requirement 1: User Registration

**User Story:** As a new user, I want to sign up with an email and password, so that I can create an account and start tracking job applications.

#### Acceptance Criteria

1. WHEN a user submits a signup form with a valid email and password, THE Auth_Service SHALL create a new user account with the password hashed using bcrypt
2. WHEN a user submits a signup form with an email that already exists, THE Auth_Service SHALL return a descriptive error message indicating the email is already taken
3. WHEN a user submits a signup form with an empty email or password, THE Auth_Service SHALL reject the request and return a validation error
4. WHEN a user account is successfully created, THE Auth_Service SHALL return a JWT token so the user is immediately logged in

### Requirement 2: User Login

**User Story:** As a registered user, I want to log in with my email and password, so that I can access my job applications.

#### Acceptance Criteria

1. WHEN a user submits valid login credentials, THE Auth_Service SHALL return a JWT token valid for 7 days
2. WHEN a user submits an incorrect email or password, THE Auth_Service SHALL return a generic error message without revealing which field is wrong
3. WHEN a user submits a login form with an empty email or password, THE Auth_Service SHALL reject the request and return a validation error
4. WHILE a user is authenticated, THE Dashboard SHALL display only that user's job applications

### Requirement 3: JWT Authentication Middleware

**User Story:** As a developer, I want all job-related routes protected by JWT verification, so that only authenticated users can access their data.

#### Acceptance Criteria

1. WHEN a request to a protected route is made without a JWT token, THE Job_Service SHALL return a 401 Unauthorized error
2. WHEN a request to a protected route is made with an invalid or expired JWT token, THE Job_Service SHALL return a 401 Unauthorized error
3. WHEN a request to a protected route is made with a valid JWT token, THE Job_Service SHALL allow the request to proceed and scope data to the authenticated user

### Requirement 4: Add Job Application

**User Story:** As a user, I want to add a new job application, so that I can track positions I have applied to.

#### Acceptance Criteria

1. WHEN a user submits a new job form with company name, role, status, and date, THE Job_Service SHALL create a new job entry associated with that user
2. WHEN a user submits a new job form without a company name or role, THE Job_Service SHALL reject the request and return a validation error
3. WHEN a new job is created without a status, THE Job_Service SHALL default the status to "Applied"
4. WHEN a new job is created, THE Dashboard SHALL display the new job immediately in the job list

### Requirement 5: Edit Job Application

**User Story:** As a user, I want to edit an existing job application, so that I can update details as my application progresses.

#### Acceptance Criteria

1. WHEN a user submits an edit form with updated fields, THE Job_Service SHALL update the job entry and return the updated job
2. WHEN a user attempts to edit a job that belongs to another user, THE Job_Service SHALL return a 403 Forbidden error
3. WHEN a user attempts to edit a job with an invalid job ID, THE Job_Service SHALL return a 404 Not Found error

### Requirement 6: Delete Job Application

**User Story:** As a user, I want to delete a job application, so that I can remove entries I no longer need.

#### Acceptance Criteria

1. WHEN a user deletes a job, THE Job_Service SHALL permanently remove the job entry from the database
2. WHEN a user attempts to delete a job that belongs to another user, THE Job_Service SHALL return a 403 Forbidden error
3. WHEN a user attempts to delete a job with an invalid job ID, THE Job_Service SHALL return a 404 Not Found error
4. WHEN a job is deleted, THE Dashboard SHALL remove the job from the displayed list immediately

### Requirement 7: Dashboard Display

**User Story:** As a user, I want to see all my job applications in a clean dashboard, so that I can get an overview of my job search.

#### Acceptance Criteria

1. WHEN a user logs in, THE Dashboard SHALL fetch and display all job applications belonging to that user
2. WHEN jobs are displayed, THE Dashboard SHALL show company name, role, status, date, and notes for each job
3. WHEN jobs are displayed, THE Dashboard SHALL render each status (Applied, Interview, Rejected, Offer) with a distinct color
4. IF a user has no job applications, THE Dashboard SHALL display an empty state message encouraging the user to add their first job

### Requirement 8: Filter by Status

**User Story:** As a user, I want to filter my job applications by status, so that I can quickly see jobs in a specific stage.

#### Acceptance Criteria

1. WHEN a user selects a status filter, THE Dashboard SHALL display only jobs matching that status
2. WHEN a user clears the status filter, THE Dashboard SHALL display all jobs
3. WHEN a status filter is active and a new job is added with a non-matching status, THE Dashboard SHALL not display the new job in the filtered view

### Requirement 9: Search by Company or Role

**User Story:** As a user, I want to search my job applications by company name or role, so that I can quickly find a specific application.

#### Acceptance Criteria

1. WHEN a user types in the search field, THE Dashboard SHALL filter and display only jobs where the company name or role contains the search term (case-insensitive)
2. WHEN the search field is cleared, THE Dashboard SHALL display all jobs (subject to any active status filter)
3. WHEN both a search term and a status filter are active, THE Dashboard SHALL apply both filters simultaneously

### Requirement 10: Analytics Summary

**User Story:** As a user, I want to see a summary count of my applications by status, so that I can understand the state of my job search at a glance.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Dashboard SHALL display a count of jobs for each status (Applied, Interview, Rejected, Offer)
2. WHEN a job is added, edited, or deleted, THE Dashboard SHALL update the analytics counts immediately
3. WHEN a user has no jobs in a particular status, THE Dashboard SHALL display zero for that status

### Requirement 11: Responsive Design

**User Story:** As a user, I want the app to be usable on both desktop and mobile devices, so that I can manage applications from any device.

#### Acceptance Criteria

1. THE Dashboard SHALL render correctly on screen widths from 320px to 1920px
2. WHEN viewed on a mobile device, THE Dashboard SHALL stack layout elements vertically for readability
3. WHEN viewed on a desktop device, THE Dashboard SHALL use a wider layout to show more information

### Requirement 12: Backend Error Handling

**User Story:** As a developer, I want all backend routes to return consistent, descriptive error responses, so that the frontend can display meaningful messages to users.

#### Acceptance Criteria

1. IF an unhandled server error occurs, THE Job_Service SHALL return a 500 status with a generic error message without leaking internal details
2. WHEN a validation error occurs, THE Auth_Service OR Job_Service SHALL return a 400 status with a message describing which field failed validation
3. THE Auth_Service SHALL hash all passwords before storing them and SHALL never return password fields in API responses

### Requirement 13: Resume Analyzer

**User Story:** As a user, I want to paste my resume text and receive AI-powered feedback, so that I can improve my resume before applying to jobs.

#### Acceptance Criteria

1. WHEN a user submits a non-empty resume text on the AI Tools page, THE AI_Service SHALL send the text to the OpenAI API and return improvement suggestions and missing keywords
2. WHEN the OpenAI API returns a response, THE AI_Tools_Page SHALL display the improvement suggestions and missing keywords in a readable, structured format
3. WHEN a user submits an empty resume text, THE AI_Service SHALL reject the request and return a 400 validation error without calling the OpenAI API
4. IF the OpenAI API returns an error or times out, THE AI_Service SHALL return a descriptive error message to the frontend without exposing the raw API error or API key

### Requirement 14: Job Match Score

**User Story:** As a user, I want to paste my resume and a job description and receive an AI-calculated match score, so that I know how well my resume fits the role.

#### Acceptance Criteria

1. WHEN a user submits both a non-empty resume text and a non-empty job description, THE AI_Service SHALL send both to the OpenAI API and return a match percentage (0–100) and improvement suggestions
2. WHEN the OpenAI API returns a match result, THE AI_Tools_Page SHALL display the match percentage prominently and list the improvement suggestions
3. WHEN a user submits an empty resume or an empty job description, THE AI_Service SHALL reject the request with a 400 validation error without calling the OpenAI API
4. IF the OpenAI API returns an error, THE AI_Service SHALL return a descriptive error message to the frontend

### Requirement 15: Smart Job Summary

**User Story:** As a user, I want to paste a job description and receive an AI-generated summary with key requirements, so that I can quickly understand what the employer is looking for.

#### Acceptance Criteria

1. WHEN a user submits a non-empty job description, THE AI_Service SHALL send it to the OpenAI API and return a short summary and a list of key requirements
2. WHEN the OpenAI API returns a summary, THE AI_Tools_Page SHALL display the summary and key requirements in a clear, readable format
3. WHEN a user submits an empty job description, THE AI_Service SHALL reject the request with a 400 validation error without calling the OpenAI API
4. IF the OpenAI API returns an error, THE AI_Service SHALL return a descriptive error message to the frontend

### Requirement 16: Secure AI API Integration

**User Story:** As a developer, I want the OpenAI API key to be stored and used only on the backend, so that it is never exposed to the client.

#### Acceptance Criteria

1. THE AI_Service SHALL read the OpenAI API key exclusively from a server-side environment variable and SHALL never include it in any response sent to the frontend
2. WHEN a request to an AI route is made without a valid JWT token, THE AI_Service SHALL return a 401 Unauthorized error without calling the OpenAI API
3. THE AI_Service SHALL enforce a maximum input length of 10,000 characters per text field to prevent excessive API costs
