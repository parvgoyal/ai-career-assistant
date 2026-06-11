/**
 * Hybrid Scoring Engine
 * 
 * Architecture: Rule-based + TF-IDF statistical NLP + LLM synthesis
 * 
 * Score Formula:
 *   final_score = (skill_score × 0.40) + (experience_score × 0.30) + (keyword_score × 0.20) + (structure_score × 0.10)
 * 
 * Why these weights:
 *   - Skills are most ATS-filtered (40%)
 *   - Experience signals seniority fit (30%)
 *   - Keyword density affects ATS pass rate (20%)
 *   - Structure signals professionalism (10%)
 */

// ── Stop words for TF-IDF ──────────────────────────────────────────────────
const STOP_WORDS = new Set([
  'the','a','an','and','or','but','in','on','at','to','for','of','with',
  'by','from','as','is','was','are','were','be','been','have','has','had',
  'do','does','did','will','would','could','should','may','might','shall',
  'this','that','these','those','i','we','you','he','she','they','it',
  'my','your','our','their','its','we','us','me','him','her','them',
  'very','just','also','both','each','few','more','most','other','some',
  'such','no','nor','not','only','own','same','so','than','too','can',
]);

// ── High-value tech skill taxonomy ────────────────────────────────────────
const SKILL_TAXONOMY = {
  frontend:    ['react','vue','angular','typescript','javascript','html','css','tailwind','sass','webpack','vite','nextjs','redux','zustand'],
  backend:     ['node','express','fastapi','django','flask','spring','rails','graphql','rest','api','grpc','microservices'],
  databases:   ['mongodb','postgresql','mysql','redis','elasticsearch','dynamodb','firebase','sqlite','prisma','sequelize'],
  devops:      ['docker','kubernetes','aws','gcp','azure','ci/cd','github actions','terraform','nginx','linux','bash'],
  ml:          ['python','tensorflow','pytorch','scikit-learn','pandas','numpy','huggingface','langchain','openai','embeddings','nlp'],
  mobile:      ['react native','flutter','swift','kotlin','ios','android','expo'],
  testing:     ['jest','pytest','cypress','playwright','unit testing','integration testing','tdd'],
  tools:       ['git','github','jira','figma','postman','linux','vim','docker'],
};

const ALL_SKILLS = new Set(Object.values(SKILL_TAXONOMY).flat());

// ── Tokenize + normalize ───────────────────────────────────────────────────
function tokenize(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s+#]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1 && !STOP_WORDS.has(t));
}

// Extract bigrams too (e.g. "machine learning", "react native")
function extractNgrams(text) {
  const lower = text.toLowerCase();
  const tokens = tokenize(text);
  const bigrams = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.push(`${tokens[i]} ${tokens[i+1]}`);
  }
  return { tokens, bigrams, all: [...tokens, ...bigrams] };
}

// ── TF-IDF inspired keyword extraction ────────────────────────────────────
function computeTermFreq(tokens) {
  const freq = {};
  for (const t of tokens) {
    freq[t] = (freq[t] || 0) + 1;
  }
  // Normalize by document length
  for (const t of Object.keys(freq)) {
    freq[t] = freq[t] / tokens.length;
  }
  return freq;
}

function extractTopKeywords(text, topN = 30) {
  const { all } = extractNgrams(text);
  const tf = computeTermFreq(all);
  
  // Boost skills from taxonomy
  for (const [term, freq] of Object.entries(tf)) {
    if (ALL_SKILLS.has(term)) tf[term] = freq * 3.0;
  }
  
  return Object.entries(tf)
    .sort(([, a], [, b]) => b - a)
    .slice(0, topN)
    .map(([term]) => term);
}

// ── Jaccard similarity for set overlap ────────────────────────────────────
function jaccardSimilarity(setA, setB) {
  if (!setA.size || !setB.size) return 0;
  const intersection = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  return intersection.size / union.size;
}

// ── Cosine similarity on term vectors ────────────────────────────────────
function cosineSimilarity(freqA, freqB) {
  const allTerms = new Set([...Object.keys(freqA), ...Object.keys(freqB)]);
  let dot = 0, magA = 0, magB = 0;
  
  for (const term of allTerms) {
    const a = freqA[term] || 0;
    const b = freqB[term] || 0;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  }
  
  if (!magA || !magB) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

// ── Extract years of experience ───────────────────────────────────────────
function extractYearsExperience(text) {
  const patterns = [
    /(\d+)\+?\s*years?\s+(?:of\s+)?experience/gi,
    /(\d+)\+?\s*yrs?\s+(?:of\s+)?experience/gi,
    /experience[:\s]+(\d+)\+?\s*years?/gi,
  ];
  
  const years = [];
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      years.push(parseInt(match[1]));
    }
  }
  return years.length ? Math.max(...years) : 0;
}

// ── Extract skills present in a text ─────────────────────────────────────
function extractSkills(text) {
  if (!text || typeof text !== 'string') return new Set();
  const lower = text.toLowerCase();
  const found = new Set();
  
  for (const skill of ALL_SKILLS) {
    // Use word boundary matching
    const pattern = new RegExp(`\\b${skill.replace(/[+]/g, '\\+')}\\b`, 'i');
    if (pattern.test(lower)) {
      found.add(skill);
    }
  }
  
  return found;
}

// ── Resume structure scoring ───────────────────────────────────────────────
function scoreResumeStructure(resumeText) {
  if (!resumeText || typeof resumeText !== 'string') {
    return { score: 0, passing: [], failing: ['Email present','GitHub profile','LinkedIn profile','Quantified achievements (numbers/metrics)','Project descriptions','Education section','Strong action verbs'] };
  }
  const text = resumeText.toLowerCase();
  const checks = {
    hasEmail:       { pass: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/.test(text), weight: 0.1, label: 'Email present' },
    hasGithub:      { pass: /github\.com/.test(text), weight: 0.15, label: 'GitHub profile' },
    hasLinkedIn:    { pass: /linkedin\.com/.test(text), weight: 0.1, label: 'LinkedIn profile' },
    hasMetrics:     { pass: /\d+%|\d+x|\$[\d,]+|\d+\s*(?:users|customers|requests|ms|seconds)/.test(text), weight: 0.25, label: 'Quantified achievements (numbers/metrics)' },
    hasProjects:    { pass: /projects?|built|developed|created|implemented|deployed/.test(text), weight: 0.2, label: 'Project descriptions' },
    hasEducation:   { pass: /education|university|college|degree|b\.?s\.?|b\.?e\.?|m\.?s\.?|bachelor|master/.test(text), weight: 0.1, label: 'Education section' },
    hasActions:     { pass: /led|built|designed|implemented|optimized|reduced|improved|increased|launched/.test(text), weight: 0.1, label: 'Strong action verbs' },
  };
  
  let score = 0;
  const passing = [], failing = [];
  
  for (const [key, check] of Object.entries(checks)) {
    if (check.pass) {
      score += check.weight;
      passing.push(check.label);
    } else {
      failing.push(check.label);
    }
  }
  
  return { score: Math.round(score * 100), passing, failing };
}

// ── Main hybrid scoring function ──────────────────────────────────────────
function computeMatchScore(resumeText, jobDescription) {
  // 1. Extract features
  const resumeSkills = extractSkills(resumeText);
  const jdSkills = extractSkills(jobDescription);
  
  const resumeNgrams = extractNgrams(resumeText);
  const jdNgrams = extractNgrams(jobDescription);
  
  const resumeFreq = computeTermFreq(resumeNgrams.all);
  const jdFreq = computeTermFreq(jdNgrams.all);
  
  const resumeKeywords = new Set(extractTopKeywords(resumeText, 40));
  const jdKeywords = new Set(extractTopKeywords(jobDescription, 40));
  
  const resumeYears = extractYearsExperience(resumeText);
  const jdYears = extractYearsExperience(jobDescription);
  
  // 2. Compute component scores
  
  // Skill score: Jaccard on taxonomy skills
  const skillJaccard = jaccardSimilarity(resumeSkills, jdSkills);
  const skillScore = Math.round(skillJaccard * 100);
  
  // Keyword score: cosine similarity on TF-IDF vectors
  const cosine = cosineSimilarity(resumeFreq, jdFreq);
  const keywordScore = Math.round(Math.min(cosine * 300, 100)); // scale up — cosine is typically low
  
  // Experience score: years comparison
  let experienceScore = 75; // default when not specified
  if (jdYears > 0 && resumeYears > 0) {
    if (resumeYears >= jdYears) {
      experienceScore = 100;
    } else {
      const ratio = resumeYears / jdYears;
      experienceScore = Math.round(ratio * 100);
    }
  } else if (jdYears > 0 && resumeYears === 0) {
    experienceScore = 50; // can't confirm experience
  }
  
  // Structure score
  const structure = scoreResumeStructure(resumeText);
  const structureScore = structure.score;
  
  // 3. Weighted final score
  const WEIGHTS = { skill: 0.40, experience: 0.30, keyword: 0.20, structure: 0.10 };
  const finalScore = Math.round(
    skillScore * WEIGHTS.skill +
    experienceScore * WEIGHTS.experience +
    keywordScore * WEIGHTS.keyword +
    structureScore * WEIGHTS.structure
  );
  
  // 4. Identify missing and matched skills
  const matchedSkills = [...resumeSkills].filter(s => jdSkills.has(s));
  const missingSkills = [...jdSkills].filter(s => !resumeSkills.has(s));
  
  // 5. Keyword gap
  const missingKeywords = [...jdKeywords]
    .filter(k => !resumeKeywords.has(k) && k.length > 3)
    .slice(0, 10);
  
  // 6. Build explainability trace
  const explanation = {
    formula: 'score = (skill×0.40) + (experience×0.30) + (keyword×0.20) + (structure×0.10)',
    components: {
      skill:      { score: skillScore,      weight: '40%', reason: `${matchedSkills.length}/${jdSkills.size} required skills found (Jaccard similarity: ${skillJaccard.toFixed(3)})` },
      experience: { score: experienceScore, weight: '30%', reason: jdYears > 0 ? `Resume shows ~${resumeYears}yr, JD requires ~${jdYears}yr` : 'Experience requirement not specified in JD' },
      keyword:    { score: keywordScore,    weight: '20%', reason: `TF-IDF cosine similarity: ${cosine.toFixed(4)} (measures vocabulary overlap)` },
      structure:  { score: structureScore,  weight: '10%', reason: `${structure.passing.length}/${Object.keys(structure.failing).length + structure.passing.length} structure checks passed` },
    },
    topInfluencers: identifyTopInfluencers(skillScore, experienceScore, keywordScore, structureScore, WEIGHTS),
  };
  
  return {
    final_score: finalScore,
    skill_score: skillScore,
    experience_score: experienceScore,
    keyword_score: keywordScore,
    structure_score: structureScore,
    matched_skills: matchedSkills,
    missing_skills: missingSkills,
    missing_keywords: missingKeywords,
    resume_years: resumeYears,
    jd_years: jdYears,
    structure_audit: structure,
    explanation,
  };
}

function identifyTopInfluencers(s, e, k, str, w) {
  const contributions = [
    { name: 'Skill Match',     contribution: s * w.skill,      score: s },
    { name: 'Experience Match', contribution: e * w.experience, score: e },
    { name: 'Keyword Density', contribution: k * w.keyword,    score: k },
    { name: 'Resume Structure', contribution: str * w.structure, score: str },
  ];
  return contributions.sort((a, b) => b.contribution - a.contribution);
}

// ── Resume-only scoring (no JD) ───────────────────────────────────────────
function scoreResumeAlone(resumeText) {
  const skills = extractSkills(resumeText);
  const keywords = extractTopKeywords(resumeText, 20);
  const structure = scoreResumeStructure(resumeText);
  const years = extractYearsExperience(resumeText);
  
  // Skill breadth score
  const skillCategories = Object.entries(SKILL_TAXONOMY)
    .filter(([, skillList]) => skillList.some(s => skills.has(s)))
    .map(([cat]) => cat);
  const skillBreadthScore = Math.min(skillCategories.length * 12, 100);
  
  // Skill depth: count total matched skills
  const skillDepthScore = Math.min(skills.size * 5, 100);
  
  const baseScore = Math.round(
    skillBreadthScore * 0.25 +
    skillDepthScore * 0.25 +
    structure.score * 0.30 +
    Math.min(years * 10, 100) * 0.20
  );
  
  return {
    score: baseScore,
    skills_found: [...skills],
    skill_categories: skillCategories,
    top_keywords: keywords,
    structure,
    years_detected: years,
    explanation: {
      formula: 'score = (skill_breadth×0.25) + (skill_depth×0.25) + (structure×0.30) + (experience×0.20)',
      components: {
        skill_breadth: { score: skillBreadthScore, reason: `Covers ${skillCategories.length} skill categories: ${skillCategories.join(', ')}` },
        skill_depth:   { score: skillDepthScore,   reason: `${skills.size} specific technical skills detected` },
        structure:     { score: structure.score,   reason: `${structure.passing.length} of 7 structure checks passed` },
        experience:    { score: Math.min(years * 10, 100), reason: years > 0 ? `~${years} years detected` : 'No explicit years mentioned' },
      },
    },
  };
}

// ── Application analytics (from stored job data) ──────────────────────────
function computeApplicationAnalytics(jobs) {
  if (!jobs || !jobs.length) {
    return {
      total: 0,
      status_distribution: {},
      interview_rate: 0,
      offer_rate: 0,
      rejection_rate: 0,
      role_conversion: [],
      timeline: [],
      insights: [{ type: 'info', message: 'No applications tracked yet. Add jobs to see data-driven insights.' }],
    };
  }
  
  const total = jobs.length;
  const byStatus = {};
  const byRole = {};
  const byCompany = {};
  const timeline = {};
  
  for (const job of jobs) {
    // Status distribution — guard against null/undefined status
    const status = job.status || 'Unknown';
    byStatus[status] = (byStatus[status] || 0) + 1;
    
    // Role clustering (normalize) — guard against null role
    const roleKey = normalizeRole(job.role || '');
    if (!byRole[roleKey]) byRole[roleKey] = { total: 0, interview: 0, offer: 0 };
    byRole[roleKey].total++;
    if (status === 'Interview' || status === 'Offer') byRole[roleKey].interview++;
    if (status === 'Offer') byRole[roleKey].offer++;
    
    // Timeline — safely handle Date object or ISO string
    let dateStr = null;
    if (job.date) {
      dateStr = (job.date instanceof Date ? job.date.toISOString() : String(job.date)).slice(0, 7);
    } else if (job.createdAt) {
      dateStr = (job.createdAt instanceof Date ? job.createdAt.toISOString() : String(job.createdAt)).slice(0, 7);
    }
    if (dateStr) timeline[dateStr] = (timeline[dateStr] || 0) + 1;
  }
  
  // Success metrics — use the guarded byStatus keys
  const interviews = byStatus['Interview'] || 0;
  const offers = byStatus['Offer'] || 0;
  const rejected = byStatus['Rejected'] || 0;
  
  const interviewRate = total > 0 ? Math.round((interviews + offers) / total * 100) : 0;
  const offerRate = (interviews + offers) > 0 ? Math.round(offers / (interviews + offers) * 100) : 0;
  const rejectionRate = total > 0 ? Math.round(rejected / total * 100) : 0;
  
  // Role conversion rates
  const roleConversion = Object.entries(byRole)
    .map(([role, data]) => ({
      role,
      total: data.total,
      interview_rate: Math.round(data.interview / data.total * 100),
      offer_rate: data.interview > 0 ? Math.round(data.offer / data.interview * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
  
  return {
    total,
    status_distribution: byStatus,
    interview_rate: interviewRate,
    offer_rate: offerRate,
    rejection_rate: rejectionRate,
    role_conversion: roleConversion,
    timeline: Object.entries(timeline).sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count })),
    insights: generateAnalyticsInsights({ total, interviewRate, offerRate, rejectionRate, roleConversion, byStatus }),
  };
}

function normalizeRole(role) {
  if (!role) return 'Unknown';
  const r = role.toLowerCase();
  if (r.includes('frontend') || r.includes('front-end') || r.includes('react') || r.includes('ui')) return 'Frontend';
  if (r.includes('backend') || r.includes('back-end') || r.includes('node') || r.includes('api')) return 'Backend';
  if (r.includes('full') && r.includes('stack')) return 'Full Stack';
  if (r.includes('data') && (r.includes('science') || r.includes('scientist'))) return 'Data Science';
  if (r.includes('machine learning') || r.includes('ml engineer') || r.includes('ai')) return 'ML/AI';
  if (r.includes('devops') || r.includes('sre') || r.includes('platform')) return 'DevOps';
  if (r.includes('mobile') || r.includes('ios') || r.includes('android')) return 'Mobile';
  return 'Other';
}

function generateAnalyticsInsights({ total, interviewRate, offerRate, rejectionRate, roleConversion, byStatus }) {
  const insights = [];
  
  if (total < 5) {
    insights.push({ type: 'info', message: `Only ${total} applications tracked. Apply to at least 20 to get statistically meaningful insights.` });
  }
  if (interviewRate === 0 && total >= 5) {
    insights.push({ type: 'warning', message: 'Zero interview callbacks. Your resume likely is not passing ATS screening. Focus on keyword optimization first.' });
  } else if (interviewRate < 10 && total >= 10) {
    insights.push({ type: 'warning', message: `Interview rate is ${interviewRate}% (industry avg is 15-25%). Your resume or application targeting needs improvement.` });
  } else if (interviewRate >= 25) {
    insights.push({ type: 'success', message: `Strong ${interviewRate}% interview rate. You are beating the industry average — focus on converting interviews to offers.` });
  }
  
  if (rejectionRate > 60) {
    insights.push({ type: 'warning', message: `${rejectionRate}% rejection rate suggests a mismatch between your profile and target roles. Consider applying to roles one level below your current target.` });
  }
  
  const bestRole = roleConversion.find(r => r.interview_rate > 0);
  if (bestRole) {
    insights.push({ type: 'success', message: `Best performance in "${bestRole.role}" roles with ${bestRole.interview_rate}% interview rate. Consider focusing applications here.` });
  }
  
  return insights;
}

module.exports = {
  computeMatchScore,
  scoreResumeAlone,
  computeApplicationAnalytics,
  extractSkills,
  extractTopKeywords,
  scoreResumeStructure,
};
