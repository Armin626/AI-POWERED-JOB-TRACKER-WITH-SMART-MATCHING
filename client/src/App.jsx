import { useState, useEffect, useCallback } from 'react';
import { jobsApi, resumeApi, applicationsApi } from './services/api';
import JobCard from './components/JobCard';
import FilterPanel from './components/FilterPanel';
import ChatSidebar from './components/ChatSidebar';
import ResumeModal from './components/ResumeModal';
import ApplyPopup from './components/ApplyPopup';
import Dashboard from './components/Dashboard';

function App() {
  // State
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

  // Load jobs
  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await jobsApi.getJobs(filters);
      setJobs(data.jobs || []);
    } catch (error) {
      console.error('Failed to load jobs:', error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Load best matches
  const loadBestMatches = async () => {
    try {
      const data = await jobsApi.getBestMatches();
      setBestMatches(data.jobs || []);
    } catch (error) {
      console.error('Failed to load best matches:', error);
    }
  };

  // Load application count
  const loadApplicationCount = async () => {
    try {
      const data = await applicationsApi.getAll();
      setApplicationCount(data.total || 0);
    } catch (error) {
      console.error('Failed to load applications:', error);
    }
  };

  // Check resume status
  const checkResume = async () => {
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
  };

  // Calculate match scores
  const calculateMatches = async () => {
    if (!resume) return;
    
    setMatchingInProgress(true);
    try {
      const result = await jobsApi.calculateMatches();
      console.log('Match result:', result);
      await loadJobs();
      await loadBestMatches();
    } catch (error) {
      console.error('Failed to calculate matches:', error);
    } finally {
      setMatchingInProgress(false);
    }
  };

  // Handle apply button - IMMEDIATELY show popup after opening link
  const handleApply = (job) => {
    setPendingApplyJob(job);
    // Open the apply URL
    window.open(job.applyUrl, '_blank');
    // Show popup immediately (small delay for UX)
    setTimeout(() => setShowApplyPopup(true), 300);
  };

  // Handle resume upload success
  const handleResumeUpload = (result) => {
    setResume({ hasResume: true, ...result });
    setTimeout(calculateMatches, 500);
  };

  // Handle popup close
  const handlePopupClose = () => {
    setShowApplyPopup(false);
    setPendingApplyJob(null);
  };

  // Handle popup confirm
  const handlePopupConfirm = (status) => {
    setShowApplyPopup(false);
    setPendingApplyJob(null);
    loadApplicationCount(); // Refresh count
  };

  // Handle chat filter updates
  const handleChatFilters = (newFilters) => {
    setFilters(newFilters);
  };

  // Initial load
  useEffect(() => {
    checkResume();
    loadJobs();
    loadBestMatches();
    loadApplicationCount();
  }, []);

  // Reload jobs when filters change
  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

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
          {/* Filter Sidebar */}
          <FilterPanel filters={filters} onFilterChange={setFilters} />

          {/* Job Feed */}
          <div className="job-feed">
            {/* Best Matches Section */}
            {bestMatches.length > 0 && (
              <div className="best-matches">
                <h2 className="best-matches-title">
                  ⭐ Best Matches for You
                </h2>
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
                  <div className="loading-spinner" style={{ margin: '0 auto', width: 40, height: 40 }}></div>
                  <p style={{ marginTop: 'var(--space-4)', color: 'var(--text-muted)' }}>Loading jobs...</p>
                </div>
              ) : jobs.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">🔍</div>
                  <h3 className="empty-state-title">No jobs found</h3>
                  <p className="empty-state-text">
                    Try adjusting your filters or search criteria
                  </p>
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

          {/* AI Chat Sidebar */}
          <ChatSidebar onJobsFound={handleChatFilters} onApply={handleApply} />
        </main>
      ) : (
        <Dashboard />
      )}

      {/* Resume Upload Modal */}
      <ResumeModal
        isOpen={showResumeModal}
        onClose={() => setShowResumeModal(false)}
        onUploadSuccess={handleResumeUpload}
        currentResume={resume?.hasResume ? resume : null}
      />

      {/* Apply Popup - Shows immediately after clicking Apply */}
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
