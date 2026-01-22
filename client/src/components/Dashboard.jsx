import { useState, useEffect } from 'react';
import { applicationsApi } from '../services/api';

// Applications Dashboard Component
export function Dashboard() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadApplications();
  }, [filter]);

  const loadApplications = async () => {
    setLoading(true);
    try {
      const data = await applicationsApi.getAll(filter);
      setApplications(data.applications || []);
    } catch (error) {
      console.error('Failed to load applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (appId, newStatus) => {
    try {
      await applicationsApi.updateStatus(appId, newStatus);
      loadApplications();
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const statusCounts = {
    applied: applications.filter(a => a.status === 'applied').length,
    interview: applications.filter(a => a.status === 'interview').length,
    offer: applications.filter(a => a.status === 'offer').length,
    rejected: applications.filter(a => a.status === 'rejected').length,
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'applied': return 'var(--primary-500)';
      case 'interview': return 'var(--warning-500)';
      case 'offer': return 'var(--success-500)';
      case 'rejected': return 'var(--danger-500)';
      default: return 'var(--neutral-500)';
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1 className="dashboard-title">📊 My Applications</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Track and manage your job applications
        </p>
      </div>

      {/* Stats */}
      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--primary-400)' }}>
            {applications.length}
          </div>
          <div className="stat-label">Total</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--warning-500)' }}>
            {statusCounts.interview}
          </div>
          <div className="stat-label">Interviews</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--success-500)' }}>
            {statusCounts.offer}
          </div>
          <div className="stat-label">Offers</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--danger-500)' }}>
            {statusCounts.rejected}
          </div>
          <div className="stat-label">Rejected</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
        {['all', 'applied', 'interview', 'offer', 'rejected'].map(status => (
          <button
            key={status}
            className={`btn ${filter === status ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => setFilter(status)}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Applications List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
          <div className="loading-spinner" style={{ margin: '0 auto' }}></div>
        </div>
      ) : applications.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <h3 className="empty-state-title">No applications yet</h3>
          <p className="empty-state-text">
            Start applying to jobs and track your progress here
          </p>
        </div>
      ) : (
        <div className="application-list">
          {applications.map(app => (
            <div key={app.id} className="application-item">
              <div className="application-info">
                <h4>{app.jobTitle}</h4>
                <p>{app.company} • {app.location}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Applied {new Date(app.appliedAt).toLocaleDateString()}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                {/* Status Timeline */}
                <div className="application-timeline">
                  {['applied', 'interview', 'offer'].map((step, i) => {
                    const stepIndex = ['applied', 'interview', 'offer'].indexOf(app.status);
                    const isCompleted = i < stepIndex || (app.status === 'offer' && i <= stepIndex);
                    const isActive = step === app.status;
                    
                    return (
                      <div key={step} className="timeline-step">
                        <div 
                          className={`timeline-dot ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
                          style={app.status === 'rejected' && step === 'applied' ? { background: 'var(--danger-500)' } : {}}
                        />
                        <span className="timeline-label">{step}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Status Dropdown */}
                <select
                  className="status-select"
                  value={app.status}
                  onChange={(e) => updateStatus(app.id, e.target.value)}
                  style={{ borderColor: getStatusColor(app.status) }}
                >
                  <option value="applied">Applied</option>
                  <option value="interview">Interview</option>
                  <option value="offer">Offer</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Dashboard;
