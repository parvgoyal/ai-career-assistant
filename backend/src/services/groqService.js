const Groq = require('groq-sdk');

const getClient = () => new Groq({ apiKey: process.env.GROQ_API_KEY });

async function callGroq(messages, attempt = 1) {
  try {
    const client = getClient();
    const completion = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.2,
    });
    return completion.choices[0].message.content;
  } catch (err) {
    console.error(`Groq call failed (attempt ${attempt}):`, err.message);
    if (attempt < 2) {
      await new Promise(r => setTimeout(r, 1200));
      return callGroq(messages, attempt + 1);
    }
    throw err;
  }
}

function parseJSON(raw) {
  const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object found in AI response');
  return JSON.parse(cleaned.slice(start, end + 1));
}

// ── Resume Analysis ──────────────────────────────────────────────────────────
async function analyzeResume(resumeText) {
  const prompt = `You are a strict senior technical recruiter at a top-tier tech company (Google/Meta/Stripe level).
Analyze this resume with zero tolerance for vagueness. Be brutally honest and specific.

Return ONLY valid JSON, no other text:
{
  "score": <integer 0-100 — be strict, average resumes score 40-55>,
  "strengths": [<3-5 specific strengths with exact evidence from the resume>],
  "weaknesses": [<3-5 specific weaknesses with exact line references>],
  "suggestions": [<5 concrete, actionable improvements — e.g. "Add a GitHub link with at least 3 pinned repos showing React, Node.js, and one full-stack project" not "improve your GitHub">],
  "missingKeywords": [<specific tech/tools missing for modern roles — e.g. "Docker", "CI/CD", "TypeScript", "REST API design">],
  "skillsToImprove": [<exactly 3 skills with specific learning path — e.g. "System Design: Study Grokking System Design, build a URL shortener and deploy it">],
  "seniorityLevel": "<Junior|Mid|Senior|Staff based on evidence in resume>",
  "targetRoles": [<3 specific job titles this resume is best suited for right now>]
}

Resume:
${resumeText}`;

  const raw = await callGroq([{ role: 'user', content: prompt }]);
  return parseJSON(raw);
}

// ── Action Plan ──────────────────────────────────────────────────────────────
async function generateActionPlan(resumeText, analysisResult) {
  const weaknesses = analysisResult.weaknesses?.join(', ') || '';
  const missing = analysisResult.missingKeywords?.join(', ') || '';
  const skills = analysisResult.skillsToImprove?.join(', ') || '';

  const prompt = `You are a senior engineering career coach. Based on this resume analysis, create a hyper-specific 7-day action plan.

Weaknesses identified: ${weaknesses}
Missing keywords: ${missing}
Skills to improve: ${skills}

Return ONLY valid JSON:
{
  "7_day_plan": [
    "Day 1: <extremely specific task — e.g. 'Set up a Node.js + Express REST API with JWT auth. Push to GitHub. Time: 3 hours'>",
    "Day 2: <specific task>",
    "Day 3: <specific task>",
    "Day 4: <specific task>",
    "Day 5: <specific task>",
    "Day 6: <specific task>",
    "Day 7: <specific task — deploy something or update resume>"
  ],
  "priority_skills": [<top 3 skills ranked by hiring impact right now>],
  "project_ideas": [
    {
      "title": "<project name>",
      "stack": "<exact tech stack>",
      "description": "<1-sentence description that would impress a recruiter>",
      "estimated_hours": <number>
    }
  ],
  "quick_wins": [<3 things that can be done today in under 30 minutes to immediately improve the resume>]
}`;

  const raw = await callGroq([{ role: 'user', content: prompt }]);
  return parseJSON(raw);
}

// ── Job Match ────────────────────────────────────────────────────────────────
async function matchJob(resumeText, jobDescription) {
  const prompt = `You are a precise ATS system + senior technical hiring manager. Evaluate this candidate objectively.

Return ONLY valid JSON:
{
  "overall_score": <integer 0-100>,
  "skill_match": <integer 0-100 — technical skills overlap>,
  "experience_match": <integer 0-100 — years and seniority alignment>,
  "project_match": <integer 0-100 — relevant project evidence>,
  "verdict": "<Strong Match|Good Match|Partial Match|Weak Match>",
  "matched_skills": [<specific technologies/tools present in BOTH resume and JD>],
  "missing_skills": [<specific technologies explicitly required in JD but absent from resume>],
  "recommended_projects": [
    {
      "title": "<project name that would close the gap>",
      "stack": "<exact tech stack from the JD>",
      "why": "<1 sentence on why this project would increase match score>"
    }
  ],
  "cover_letter_angle": "<1 specific angle to lead with in a cover letter based on strongest matches>",
  "interview_risk_areas": [<topics the interviewer will likely probe based on gaps>]
}

Resume:
${resumeText}

Job Description:
${jobDescription}`;

  const raw = await callGroq([{ role: 'user', content: prompt }]);
  return parseJSON(raw);
}

// ── Job Summary ──────────────────────────────────────────────────────────────
async function summarizeJob(jobDescription) {
  const prompt = `You are a senior engineer helping a candidate quickly understand a job posting.

Return ONLY valid JSON:
{
  "summary": "<2-3 sentences: what the company does, what this role does day-to-day, and the main challenge>",
  "keyRequirements": [<must-have skills/experience with specificity — e.g. "3+ years React with hooks and state management">],
  "niceToHave": [<bonus skills explicitly mentioned>],
  "red_flags": [<any concerning signals — e.g. "10 years experience for mid-level role", "unpaid equity only", "vague responsibilities">],
  "salary_signals": "<salary range if mentioned, else 'Not disclosed'>",
  "company_stage": "<Startup|Series A-C|Growth|Enterprise|Unknown>",
  "interview_likely_topics": [<4-5 specific technical topics to prepare based on the JD>]
}

Job Description:
${jobDescription}`;

  const raw = await callGroq([{ role: 'user', content: prompt }]);
  return parseJSON(raw);
}

// ── Interview Questions ──────────────────────────────────────────────────────
async function generateInterviewQuestions(role) {
  const prompt = `You are a principal engineer who has interviewed 200+ candidates for ${role} roles at top tech companies.
Generate realistic, high-signal interview questions actually asked at companies like Google, Meta, Stripe, Airbnb.

Return ONLY valid JSON:
{
  "technical": [<5 specific technical questions with the exact concept being tested in parentheses — e.g. "Implement a debounce function from scratch. (closure, timing, JS fundamentals)">],
  "behavioral": [<4 STAR-format behavioral questions with the competency being evaluated>],
  "situational": [<3 system design or real-world scenario questions>],
  "likely_topics": [<top 5 technical topics to study for this role>],
  "preparation_tips": [<3 specific preparation tips for this exact role>]
}`;

  const raw = await callGroq([{ role: 'user', content: prompt }]);
  return parseJSON(raw);
}

// ── "What Next" Career Advisor ───────────────────────────────────────────────
async function getNextSteps(resumeText, jobs) {
  const jobSummary = jobs.slice(0, 5).map(j => `${j.company} - ${j.role} (${j.status})`).join('\n');

  const prompt = `You are a senior career coach with deep knowledge of the tech hiring market in 2025.
Analyze this candidate's resume and job search activity and give sharp, personalized advice.

Return ONLY valid JSON:
{
  "headline_insight": "<1 sharp sentence about the biggest thing holding this candidate back right now>",
  "next_3_actions": [
    {
      "action": "<specific action>",
      "why": "<why this will move the needle>",
      "time_required": "<e.g. 2 hours>",
      "priority": "<High|Medium>"
    }
  ],
  "job_search_health": "<Healthy|Needs Attention|Critical — based on application activity>",
  "pattern_observations": [<2-3 observations about their job search pattern — e.g. "Applying to senior roles but resume shows junior-level projects">],
  "skill_gap_heatmap": {
    "critical": [<skills urgently needed>],
    "important": [<skills that would help>],
    "optional": [<nice to have>]
  }
}

Resume:
${resumeText}

Recent job applications:
${jobSummary || 'No applications yet'}`;

  const raw = await callGroq([{ role: 'user', content: prompt }]);
  return parseJSON(raw);
}

module.exports = {
  analyzeResume,
  generateActionPlan,
  matchJob,
  summarizeJob,
  generateInterviewQuestions,
  getNextSteps,
};
