import { useState, useEffect, useCallback, useRef } from 'react';
import { jobsApi, resumeApi, applicationsApi } from './services/api';
import JobCard from './components/JobCard';
import FilterPanel from './components/FilterPanel';
import ChatSidebar from './components/ChatSidebar';
import ResumeModal from './components/ResumeModal';
import ApplyPopup from './components/ApplyPopup';
import Dashboard from './components/Dashboard';

function App() {
  const [view, setView] = useState('jobs');
  const [jobs, setJobs] = useState([]);
  const [bestMatches, setBestMatches] = useState([]);
  const [filters, setFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [resume, setResume] = useState(null);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [pendingApplyJob, setPendingApplyJob] = useState(null);
  const [showApplyPopup, setShowApplyPopup] = useState(false);
  const [matchingInProgress, setMatchingInProgress] = useState(false);
  const [applicationCount, setApplicationCount] = useState(0);

  // Track if initial load has happened
  const initialLoadDone = useRef(false);

  // Load jobs - stable reference, reads filters from argument
  const loadJobs = useCallback(async (currentFilters) => {
    setLoading(true);
    try {
      const data = await jobsApi.getJobs(currentFilters || {});
      setJobs(data.jobs || []);
    } catch (error) {
      console.error('Failed to load jobs:', error);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []); // no dependencies — filters passed as argument

  const loadBestMatches = useCallback(async () => {
    try {
      const data = await jobsApi.getBestMatches();
      setBestMatches(data.jobs || []);
    } catch (error) {
      console.error('Failed to load best matches:', error);
    }
  }, []);

  const loadApplicationCount = useCallback(async () => {
    try {
      const data = await applicationsApi.getAll();
      setApplicationCount(data.total || 0);
    } catch (error) {
      console.error('Failed to load applications:', error);
    }
  }, []);

  const checkResume = useCallback(async () => {
    try {
      const data = await resumeApi.get();
      if (data.hasResume) {
        setResume(data);
      } else {
        setTimeout(() => setShowResumeModal(true), 1500);
      }
    } catch (error) {
      console.error('Failed to check resume:', error);
    }
  }, []);

  // ── Initial load — runs exactly once ──────────────────────────────────────
  useEffect(() => {
    if (initialLoadDone.current) return;
    initialLoadDone.current = true;

    checkResume();
    loadJobs({});
    loadBestMatches();
    loadApplicationCount();
  }, [checkResume, loadJobs, loadBestMatches, loadApplicationCount]);

  // ── Re-fetch when filters change (but not on mount) ───────────────────────
  const filtersRef = useRef(null);
  useEffect(() => {
    // Skip the very first render (handled by initial load above)
    if (filtersRef.current === null) {
      filtersRef.current = filters;
      return;
    }
    filtersRef.current = filters;
    loadJobs(filters);
  }, [filters, loadJobs]);

  // Calculate match scores
  const calculateMatches = async () => {
    if (!resume) return;
    setMatchingInProgress(true);
    try {
      await jobsApi.calculateMatches();
      await loadJobs(filters);
      await loadBestMatches();
    } catch (error) {
      console.error('Failed to calculate matches:', error);
    } finally {
      setMatchingInProgress(false);
    }
  };

  const handleApply = (job) => {
    setPendingApplyJob(job);
    window.open(job.applyUrl, '_blank');
    setTimeout(() => setShowApplyPopup(true), 300);
  };

  const handleResumeUpload = (result) => {
    setResume({ hasResume: true, ...result });
    setTimeout(calculateMatches, 500);
  };

  const handlePopupClose = () => {
    setShowApplyPopup(false);
    setPendingApplyJob(null);
  };

  const handlePopupConfirm = () => {
    setShowApplyPopup(false);
    setPendingApplyJob(null);
    loadApplicationCount();
  };

  const handleChatFilters = (newFilters) => {
    setFilters(newFilters);
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <div className="logo-icon">🎯</div>
            <span>JobMatch AI</span>
          </div>

          <nav className="nav">
            <button
              className={`nav-link ${view === 'jobs' ? 'active' : ''}`}
              onClick={() => setView('jobs')}
            >
              Jobs
            </button>
            <button
              className={`nav-link ${view === 'dashboard' ? 'active' : ''}`}
              onClick={() => setView('dashboard')}
            >
              My Applications
              {applicationCount > 0 && (
                <span style={{
                  marginLeft: '6px',
                  background: 'var(--primary-600)',
                  color: 'white',
                  padding: '2px 6px',
                  borderRadius: '10px',
                  fontSize: '0.7rem'
                }}>
                  {applicationCount}
                </span>
              )}
            </button>
          </nav>

          <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
            {resume?.hasResume && (
              <span style={{ fontSize: '0.75rem', color: 'var(--success-600)' }}>
                ✓ Resume
              </span>
            )}
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShowResumeModal(true)}
            >
              📄 {resume?.hasResume ? 'Update' : 'Upload'} Resume
            </button>
            {resume?.hasResume && (
              <button
                className="btn btn-primary btn-sm"
                onClick={calculateMatches}
                disabled={matchingInProgress}
              >
                {matchingInProgress ? '⏳ Matching...' : '✨ Calculate Matches'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {view === 'jobs' ? (
        <main className="main-layout">
          <FilterPanel filters={filters} onFilterChange={setFilters} />

          <div className="job-feed">
            {/* Best Matches */}
            {bestMatches.length > 0 && (
              <div className="best-matches">
                <h2 className="best-matches-title">⭐ Best Matches for You</h2>
                <div className="best-matches-grid">
                  {bestMatches.slice(0, 6).map(job => (
                    <JobCard key={job.id} job={job} onApply={handleApply} />
                  ))}
                </div>
              </div>
            )}

            {/* All Jobs */}
            <div>
              <div className="section-header">
                <h2 className="section-title">
                  All Jobs <span>({jobs.length} found)</span>
                </h2>
              </div>

              {loading ? (
                <div style={{ textAlign: 'center', padding: 'var(--space-12)' }}>
                  <div className="loading-spinner" style={{ margin: '0 auto', width: 40, height: 40 }} />
                  <p style={{ marginTop: 'var(--space-4)', color: 'var(--text-muted)' }}>
                    Loading jobs... (first load may take ~5 seconds)
                  </p>
                </div>
              ) : jobs.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">🔍</div>
                  <h3 className="empty-state-title">No jobs found</h3>
                  <p className="empty-state-text">Try adjusting your filters or search criteria</p>
                </div>
              ) : (
                <div className="job-grid">
                  {jobs.map(job => (
                    <JobCard key={job.id} job={job} onApply={handleApply} />
                  ))}
                </div>
              )}
            </div>
          </div>

          <ChatSidebar onJobsFound={handleChatFilters} onApply={handleApply} />
        </main>
      ) : (
        <Dashboard />
      )}

      <ResumeModal
        isOpen={showResumeModal}
        onClose={() => setShowResumeModal(false)}
        onUploadSuccess={handleResumeUpload}
        currentResume={resume?.hasResume ? resume : null}
      />

      {showApplyPopup && pendingApplyJob && (
        <ApplyPopup
          job={pendingApplyJob}
          onClose={handlePopupClose}
          onConfirm={handlePopupConfirm}
        />
      )}
    </div>
  );
}

export default App;
