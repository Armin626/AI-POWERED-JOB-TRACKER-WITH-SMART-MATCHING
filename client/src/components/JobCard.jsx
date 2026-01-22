import { useState } from 'react';

// Job Card Component
export function JobCard({ job, onApply }) {
  const matchClass = job.matchScore 
    ? job.matchScore > 70 ? 'high' 
    : job.matchScore >= 40 ? 'medium' 
    : 'low'
    : 'low';

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  const handleApply = (e) => {
    e.stopPropagation();
    onApply(job);
    // App.jsx handles window.open and showing popup
  };

  return (
    <div className="job-card">
      <div className="job-card-header">
        <div>
          <h3 className="job-title">{job.title}</h3>
          <p className="job-company">{job.company}</p>
        </div>
        {job.matchScore !== null && job.matchScore !== undefined && (
          <div className={`match-badge ${matchClass}`}>
            <span>⚡</span>
            {job.matchScore}%
          </div>
        )}
      </div>

      <div className="job-meta">
        <span className="job-meta-item">📍 {job.location}</span>
        <span className="job-meta-item">💼 {job.jobType}</span>
        <span className="job-meta-item">🏠 {job.workMode}</span>
        <span className="job-meta-item">📅 {formatDate(job.postedDate)}</span>
      </div>

      <p className="job-description">{job.description}</p>

      <div className="job-skills">
        {job.skills.slice(0, 5).map((skill, i) => (
          <span key={i} className="job-skill">{skill}</span>
        ))}
      </div>

      {job.matchReasons && job.matchReasons.length > 0 && (
        <div className="job-match-reasons">
          ✨ {job.matchReasons[0]}
        </div>
      )}

      <div className="job-footer">
        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          {job.salary || 'Salary not specified'}
        </span>
        <button className="btn btn-primary btn-sm" onClick={handleApply}>
          Apply Now →
        </button>
      </div>
    </div>
  );
}

export default JobCard;
