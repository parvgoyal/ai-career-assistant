import { useState, useEffect } from 'react';
import api from '../api/axios';
import ResumeAnalyzer from '../components/ai/ResumeAnalyzer';
import JobMatchScore from '../components/ai/JobMatchScore';
import JobSummary from '../components/ai/JobSummary';
import InterviewGenerator from '../components/ai/InterviewGenerator';
import WhatNext from '../components/ai/WhatNext';
import InsightsDashboard from '../components/ai/InsightsDashboard';

const TABS = [
  { label: '🧭 What Next?',       key: 'whatnext' },
  { label: '📄 Resume Analyzer',  key: 'resume' },
  { label: '🎯 Job Match',        key: 'match' },
  { label: '📊 Insights',         key: 'insights' },
  { label: '📋 Job Summary',      key: 'summary' },
  { label: '🎤 Interview Prep',   key: 'interview' },
];

export default function AIToolsPage() {
  const [activeTab, setActiveTab] = useState('whatnext');
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    api.get('/jobs').then(res => setJobs(res.data)).catch(() => {});
  }, []);

  const renderTab = () => {
    switch (activeTab) {
      case 'whatnext':   return <WhatNext jobs={jobs} />;
      case 'resume':     return <ResumeAnalyzer />;
      case 'match':      return <JobMatchScore />;
      case 'insights':   return <InsightsDashboard />;
      case 'summary':    return <JobSummary />;
      case 'interview':  return <InterviewGenerator />;
      default:           return null;
    }
  };

  return (
    <main className="page">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>AI Career Assistant</h1>
        <p style={{ color: 'var(--text2)', fontSize: 14 }}>
          Intelligent, recruiter-level insights to accelerate your job search
        </p>
      </div>

      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '10px 18px', border: 'none', background: 'transparent', cursor: 'pointer',
              fontWeight: activeTab === tab.key ? 600 : 400, fontSize: 14,
              color: activeTab === tab.key ? 'var(--text)' : 'var(--text2)',
              borderBottom: activeTab === tab.key ? '2px solid var(--accent)' : '2px solid transparent',
              marginBottom: -1, transition: 'all 0.15s',
            }}>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="card">
        {renderTab()}
      </div>
    </main>
  );
}
