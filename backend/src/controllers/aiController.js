const groq = require('../services/groqService');
const engine = require('../services/scoringEngine');
const ScoreHistory = require('../models/ScoreHistory');
const Job = require('../models/Job');

const MAX_LEN = 10000;

function validate(value, name, res, minLen = 0) {
  if (!value || !value.trim()) { res.status(400).json({ error: `${name} is required` }); return false; }
  if (value.length > MAX_LEN)  { res.status(400).json({ error: `${name} exceeds 10,000 character limit` }); return false; }
  if (value.trim().length < minLen) { res.status(400).json({ error: `${name} too short (min ${minLen} chars)` }); return false; }
  return true;
}

/**
 * Resume Analysis — Hybrid: rule-based scoring + LLM insights
 * The statistical score is computed first, then LLM adds qualitative context.
 * This ensures the score is deterministic and explainable.
 */
const analyzeResume = async (req, res) => {
  const { resumeText } = req.body;
  if (!validate(resumeText, 'resumeText', res, 100)) return;

  try {
    // 1. Rule-based scoring (deterministic, fast)
    const statistical = engine.scoreResumeAlone(resumeText);

    // 2. LLM qualitative analysis (contextual, non-deterministic)
    const llmResult = await groq.analyzeResume(resumeText);

    // 3. Merge: use statistical score as ground truth, LLM for narratives
    const finalResult = {
      // Score from rule-based engine (explainable)
      score: statistical.score,
      score_breakdown: statistical.explanation.components,
      score_formula: statistical.explanation.formula,

      // Structure audit
      structure_audit: statistical.structure,
      skills_detected: statistical.skills_found,
      skill_categories: statistical.skill_categories,
      years_detected: statistical.years_detected,

      // LLM qualitative insights
      strengths: llmResult.strengths || [],
      weaknesses: llmResult.weaknesses || [],
      suggestions: llmResult.suggestions || [],
      missingKeywords: statistical.top_keywords.slice(0, 8), // statistical
      skillsToImprove: llmResult.skillsToImprove || [],
      seniorityLevel: llmResult.seniorityLevel,
      targetRoles: llmResult.targetRoles || [],

      // Explainability
      why_this_score: buildScoreExplanation(statistical),
    };

    // 4. Persist score history
    await ScoreHistory.create({
      userId: req.user.id,
      type: 'resume',
      score: statistical.score,
      breakdown: statistical.explanation.components,
    }).catch(() => {}); // non-blocking

    res.json(finalResult);
  } catch (err) {
    console.error('analyzeResume error:', err.message);
    res.status(502).json({ error: err.message || 'AI service temporarily unavailable' });
  }
};

function buildScoreExplanation(stat) {
  const { components } = stat.explanation;
  const sorted = Object.entries(components).sort(([, a], [, b]) => b.score - a.score);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  return `Your score of ${stat.score}/100 is most helped by ${best[0]} (${best[1].score}/100) and most hurt by ${worst[0]} (${worst[1].score}/100). ${stat.structure.failing.length > 0 ? `Quick structure wins: add ${stat.structure.failing.slice(0,2).join(', ')}.` : ''}`;
}

/**
 * Job Match — Hybrid: TF-IDF + Jaccard skill matching + LLM narrative
 */
const jobMatch = async (req, res) => {
  const { resumeText, jobDescription } = req.body;
  if (!validate(resumeText, 'resumeText', res, 50)) return;
  if (!validate(jobDescription, 'jobDescription', res, 50)) return;

  try {
    // 1. Statistical match (deterministic)
    const statistical = engine.computeMatchScore(resumeText, jobDescription);

    // 2. LLM narrative (contextual)
    const llmResult = await groq.matchJob(resumeText, jobDescription);

    const finalResult = {
      // Statistical scores (explainable)
      overall_score: statistical.final_score,
      skill_score: statistical.skill_score,
      experience_score: statistical.experience_score,
      keyword_score: statistical.keyword_score,
      structure_score: statistical.structure_score,

      // Matched/missing from statistical engine
      matched_skills: statistical.matched_skills,
      missing_skills: statistical.missing_skills,
      missing_keywords: statistical.missing_keywords,

      // Experience data
      resume_years: statistical.resume_years,
      jd_years: statistical.jd_years,

      // Explainability
      score_formula: statistical.explanation.formula,
      score_breakdown: statistical.explanation.components,
      top_influencers: statistical.explanation.topInfluencers,
      why_this_score: `Skill overlap (Jaccard): ${(statistical.skill_score/100).toFixed(2)}, Keyword cosine similarity: ${statistical.explanation.components.keyword.reason}`,

      // LLM qualitative context
      verdict: llmResult.verdict || scoreToVerdict(statistical.final_score),
      recommended_projects: llmResult.recommended_projects || [],
      cover_letter_angle: llmResult.cover_letter_angle || '',
      interview_risk_areas: llmResult.interview_risk_areas || [],
    };

    // Persist
    await ScoreHistory.create({
      userId: req.user.id,
      type: 'match',
      score: statistical.final_score,
      breakdown: statistical.explanation.components,
    }).catch(() => {});

    res.json(finalResult);
  } catch (err) {
    console.error('jobMatch error:', err.message);
    res.status(502).json({ error: err.message || 'AI service temporarily unavailable' });
  }
};

function scoreToVerdict(score) {
  if (score >= 75) return 'Strong Match';
  if (score >= 55) return 'Good Match';
  if (score >= 35) return 'Partial Match';
  return 'Weak Match';
}

/**
 * Application Analytics — pure data, no LLM
 */
const getAnalytics = async (req, res) => {
  try {
    const jobs = await Job.find({ userId: req.user.id }).lean();
    const analytics = engine.computeApplicationAnalytics(jobs || []);
    res.json(analytics || { total: 0, status_distribution: {}, interview_rate: 0, offer_rate: 0, rejection_rate: 0, role_conversion: [], timeline: [], insights: [] });
  } catch (err) {
    console.error('getAnalytics error:', err.message, err.stack);
    res.status(500).json({ error: 'Failed to compute analytics: ' + err.message });
  }
};

/**
 * Score History — show progress over time
 */
const getScoreHistory = async (req, res) => {
  try {
    const history = await ScoreHistory.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const resumeHistory = history.filter(h => h.type === 'resume');
    const matchHistory = history.filter(h => h.type === 'match');

    res.json({
      resume_history: resumeHistory.map(h => ({ score: h.score, date: h.createdAt, breakdown: h.breakdown })),
      match_history: matchHistory.map(h => ({ score: h.score, date: h.createdAt })),
      resume_trend: computeTrend(resumeHistory.map(h => h.score)),
      best_resume_score: resumeHistory.length ? Math.max(...resumeHistory.map(h => h.score)) : null,
      latest_resume_score: resumeHistory[0]?.score || null,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
};

function computeTrend(scores) {
  if (scores.length < 2) return 'insufficient_data';
  const recent = scores.slice(0, Math.min(3, scores.length));
  const older = scores.slice(Math.min(3, scores.length));
  if (!older.length) return 'insufficient_data';
  const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
  const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
  const delta = recentAvg - olderAvg;
  if (delta > 5) return 'improving';
  if (delta < -5) return 'declining';
  return 'stable';
}

// ── Other endpoints (LLM-only, unchanged) ────────────────────────────────
const jobSummary = async (req, res) => {
  const { jobDescription } = req.body;
  if (!validate(jobDescription, 'jobDescription', res, 50)) return;
  try {
    res.json(await groq.summarizeJob(jobDescription));
  } catch (err) {
    console.error('jobSummary error:', err.message);
    res.status(502).json({ error: err.message || 'AI service temporarily unavailable' });
  }
};

const interviewQuestions = async (req, res) => {
  const { role } = req.body;
  if (!role?.trim()) return res.status(400).json({ error: 'role is required' });
  try {
    res.json(await groq.generateInterviewQuestions(role.trim()));
  } catch (err) {
    console.error('interviewQuestions error:', err.message);
    res.status(502).json({ error: err.message || 'AI service temporarily unavailable' });
  }
};

const generateActionPlan = async (req, res) => {
  const { resumeText, analysisResult } = req.body;
  if (!validate(resumeText, 'resumeText', res, 100)) return;
  if (!analysisResult) return res.status(400).json({ error: 'analysisResult is required' });
  try {
    res.json(await groq.generateActionPlan(resumeText, analysisResult));
  } catch (err) {
    console.error('generateActionPlan error:', err.message);
    res.status(502).json({ error: err.message || 'AI service temporarily unavailable' });
  }
};

const getNextSteps = async (req, res) => {
  const { resumeText, jobs } = req.body;
  if (!validate(resumeText, 'resumeText', res, 100)) return;
  try {
    // Enrich with real analytics
    const dbJobs = await Job.find({ userId: req.user.id }).lean();
    const analytics = engine.computeApplicationAnalytics(dbJobs);
    const result = await groq.getNextSteps(resumeText, dbJobs);
    res.json({ ...result, application_analytics: analytics });
  } catch (err) {
    console.error('getNextSteps error:', err.message);
    res.status(502).json({ error: err.message || 'AI service temporarily unavailable' });
  }
};

module.exports = {
  analyzeResume,
  generateActionPlan,
  jobMatch,
  jobSummary,
  interviewQuestions,
  getNextSteps,
  getAnalytics,
  getScoreHistory,
};
