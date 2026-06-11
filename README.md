# AI-Powered Job Application Tracker

A full-stack web app for tracking job applications with AI-powered resume analysis, job match scoring, and smart job summaries.

## Tech Stack

- **Frontend**: React + Vite, React Router, Axios
- **Backend**: Node.js, Express, Mongoose, JWT, bcryptjs, OpenAI SDK
- **Database**: MongoDB (Atlas recommended)
- **Testing**: Jest, fast-check (property-based), supertest, @testing-library/react

---

## Local Setup

### Prerequisites

- Node.js >= 18
- MongoDB (local or Atlas)
- OpenAI API key

### 1. Clone and install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment variables

**backend/.env**
```
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/jobtracker
JWT_SECRET=your_jwt_secret_here
OPENAI_API_KEY=sk-...
PORT=5000
```

**frontend/.env**
```
VITE_API_URL=http://localhost:5000/api
```

### 3. Run locally

```bash
# Terminal 1 — backend
cd backend
npm start

# Terminal 2 — frontend
cd frontend
npm run dev
```

Visit `http://localhost:5173`

---

## Running Tests

```bash
# Backend (Jest + supertest + fast-check)
cd backend
npm test

# Frontend (Jest + @testing-library/react + fast-check)
cd frontend
npm test
```

---

## Sample Test Data

```js
const sampleJobs = [
  { company: "Acme Corp",   role: "Frontend Developer",  status: "Applied",   date: "2024-01-15", notes: "Applied via LinkedIn" },
  { company: "TechCo",      role: "Full Stack Engineer",  status: "Interview", date: "2024-01-20", notes: "Phone screen scheduled" },
  { company: "StartupXYZ",  role: "React Developer",      status: "Rejected",  date: "2024-01-10", notes: "" },
  { company: "BigBank",     role: "Software Engineer",    status: "Offer",     date: "2024-01-25", notes: "Offer: $120k + equity" },
];
```

---

## Deployment

### Backend → Render

1. Create a new **Web Service** on [Render](https://render.com)
2. Connect your GitHub repo, set root directory to `backend`
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables: `MONGO_URI`, `JWT_SECRET`, `OPENAI_API_KEY`, `PORT`

### Frontend → Vercel

1. Import your GitHub repo on [Vercel](https://vercel.com)
2. Set root directory to `frontend`
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add environment variable: `VITE_API_URL=https://your-render-backend.onrender.com/api`

The `vercel.json` in the frontend folder handles client-side routing rewrites automatically.
