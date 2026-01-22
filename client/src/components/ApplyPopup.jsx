import { useState } from 'react';
import { applicationsApi } from '../services/api';

// Apply Popup Component - Shows when user returns after clicking Apply
export function ApplyPopup({ job, onClose, onConfirm }) {
  const [loading, setLoading] = useState(false);

  const handleOption = async (option) => {
    setLoading(true);
    
    try {
      if (option === 'yes') {
        await applicationsApi.create(job.id, 'applied');
        onConfirm('applied');
      } else if (option === 'earlier') {
        await applicationsApi.create(job.id, 'applied');
        onConfirm('applied (earlier)');
      } else {
        onClose();
      }
    } catch (error) {
      console.error('Failed to save application:', error);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="apply-popup">
      <div className="apply-popup-header">
        <div className="apply-popup-icon">✨</div>
        <div>
          <div className="apply-popup-title">Did you apply?</div>
          <div className="apply-popup-job">{job.title} at {job.company}</div>
        </div>
        <button 
          onClick={onClose} 
          style={{ 
            background: 'none', 
            border: 'none', 
            color: 'var(--text-muted)', 
            cursor: 'pointer',
            fontSize: '1.25rem',
            marginLeft: 'auto'
          }}
        >
          ×
        </button>
      </div>

      <div className="apply-popup-options">
        <button 
          className="apply-popup-option primary" 
          onClick={() => handleOption('yes')}
          disabled={loading}
        >
          ✅ Yes, I applied!
        </button>
        <button 
          className="apply-popup-option" 
          onClick={() => handleOption('no')}
          disabled={loading}
        >
          👀 No, just browsing
        </button>
        <button 
          className="apply-popup-option" 
          onClick={() => handleOption('earlier')}
          disabled={loading}
        >
          📝 I applied earlier
        </button>
      </div>
    </div>
  );
}

export default ApplyPopup;
