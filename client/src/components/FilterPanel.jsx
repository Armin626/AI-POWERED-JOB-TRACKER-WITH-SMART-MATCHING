import { useState, useEffect } from 'react';
import { jobsApi } from '../services/api';

// Filter Panel Component
export function FilterPanel({ filters, onFilterChange }) {
  const [skills, setSkills] = useState([]);
  const [locations, setLocations] = useState([]);

  useEffect(() => {
    // Load available skills and locations
    jobsApi.getSkills().then(data => setSkills(data.skills || []));
    jobsApi.getLocations().then(data => setLocations(data.locations || []));
  }, []);

  const handleChange = (key, value) => {
    onFilterChange({ ...filters, [key]: value });
  };

  const toggleSkill = (skill) => {
    const currentSkills = filters.skills || [];
    const newSkills = currentSkills.includes(skill)
      ? currentSkills.filter(s => s !== skill)
      : [...currentSkills, skill];
    handleChange('skills', newSkills);
  };

  const clearFilters = () => {
    onFilterChange({});
  };

  const hasActiveFilters = Object.values(filters).some(v => 
    v && (Array.isArray(v) ? v.length > 0 : true)
  );

  return (
    <div className="filter-panel">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>🔍 Filters</h3>
        {hasActiveFilters && (
          <button className="btn btn-ghost btn-sm" onClick={clearFilters}>
            Clear all
          </button>
        )}
      </div>

      {/* Title Search */}
      <div className="filter-section">
        <label className="label">Role / Title</label>
        <input
          type="text"
          className="input"
          placeholder="Search jobs..."
          value={filters.title || ''}
          onChange={(e) => handleChange('title', e.target.value)}
        />
      </div>

      {/* Skills Multi-select */}
      <div className="filter-section">
        <label className="label">Skills</label>
        <div className="skill-tags">
          {['React', 'Node.js', 'Python', 'TypeScript', 'AWS', 'Docker', 'Java', 'Go'].map(skill => (
            <button
              key={skill}
              className={`skill-tag ${(filters.skills || []).includes(skill) ? 'selected' : ''}`}
              onClick={() => toggleSkill(skill)}
            >
              {skill}
            </button>
          ))}
        </div>
      </div>

      {/* Date Posted */}
      <div className="filter-section">
        <label className="label">Date Posted</label>
        <div className="filter-options">
          {[
            { value: '', label: 'Any time' },
            { value: 'day', label: 'Last 24 hours' },
            { value: 'week', label: 'Last week' },
            { value: 'month', label: 'Last month' },
          ].map(option => (
            <button
              key={option.value}
              className={`filter-option ${filters.datePosted === option.value ? 'active' : ''}`}
              onClick={() => handleChange('datePosted', option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Job Type */}
      <div className="filter-section">
        <label className="label">Job Type</label>
        <div className="filter-options">
          {[
            { value: '', label: 'All types' },
            { value: 'full-time', label: 'Full-time' },
            { value: 'part-time', label: 'Part-time' },
            { value: 'contract', label: 'Contract' },
            { value: 'internship', label: 'Internship' },
          ].map(option => (
            <button
              key={option.value}
              className={`filter-option ${filters.jobType === option.value ? 'active' : ''}`}
              onClick={() => handleChange('jobType', option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Work Mode */}
      <div className="filter-section">
        <label className="label">Work Mode</label>
        <div className="filter-options">
          {[
            { value: '', label: 'All modes' },
            { value: 'remote', label: '🏠 Remote' },
            { value: 'hybrid', label: '🔄 Hybrid' },
            { value: 'on-site', label: '🏢 On-site' },
          ].map(option => (
            <button
              key={option.value}
              className={`filter-option ${filters.workMode === option.value ? 'active' : ''}`}
              onClick={() => handleChange('workMode', option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Location */}
      <div className="filter-section">
        <label className="label">Location</label>
        <input
          type="text"
          className="input"
          placeholder="City or region..."
          value={filters.location || ''}
          onChange={(e) => handleChange('location', e.target.value)}
        />
      </div>

      {/* Country/Region */}
      <div className="filter-section">
        <label className="label">Country/Region</label>
        <div className="filter-options" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          {[
            { value: '', label: 'All countries' },
            { value: 'us', label: '🇺🇸 USA' },
            { value: 'gb', label: '🇬🇧 UK' },
            { value: 'ca', label: '🇨🇦 Canada' },
            { value: 'in', label: '🇮🇳 India' },
            { value: 'au', label: '🇦🇺 Australia' },
            { value: 'de', label: '🇩🇪 Germany' },
            { value: 'fr', label: '🇫🇷 France' },
          ].map(option => (
            <button
              key={option.value}
              className={`filter-option ${filters.country === option.value ? 'active' : ''}`}
              onClick={() => handleChange('country', option.value)}
              style={{ fontSize: '0.9rem', padding: '0.5rem' }}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Match Score */}
      <div className="filter-section">
        <label className="label">Match Score</label>
        <div className="filter-options">
          {[
            { value: '', label: 'All matches' },
            { value: 'high', label: '🟢 High (>70%)' },
            { value: 'medium', label: '🟡 Medium (40-70%)' },
          ].map(option => (
            <button
              key={option.value}
              className={`filter-option ${filters.matchScore === option.value ? 'active' : ''}`}
              onClick={() => handleChange('matchScore', option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default FilterPanel;
