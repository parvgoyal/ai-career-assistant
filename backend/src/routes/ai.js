const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const {
  analyzeResume,
  generateActionPlan,
  jobMatch,
  jobSummary,
  interviewQuestions,
  getNextSteps,
  getAnalytics,
  getScoreHistory,
} = require('../controllers/aiController');

router.use(authMiddleware);

router.post('/resume-analysis', analyzeResume);
router.post('/action-plan', generateActionPlan);
router.post('/job-match', jobMatch);
router.post('/job-summary', jobSummary);
router.post('/interview-questions', interviewQuestions);
router.post('/next-steps', getNextSteps);
router.get('/analytics', getAnalytics);
router.get('/score-history', getScoreHistory);

module.exports = router;
