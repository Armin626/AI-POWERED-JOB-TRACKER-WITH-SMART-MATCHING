import { useState, useRef } from 'react';
import { resumeApi } from '../services/api';

// Resume Upload Modal Component
export function ResumeModal({ isOpen, onClose, onUploadSuccess, currentResume }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFile = async (file) => {
    if (!file) return;
    
    const validTypes = ['application/pdf', 'text/plain'];
    if (!validTypes.includes(file.type)) {
      setError('Please upload a PDF or TXT file');
      return;
    }

    setError('');
    setUploading(true);

    try {
      const result = await resumeApi.upload(file);
      if (result.error) {
        setError(result.error);
      } else {
        onUploadSuccess(result);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">📄 Upload Your Resume</h2>
          <p className="modal-subtitle">
            Upload your resume to get personalized job match scores
          </p>
        </div>

        {currentResume && (
          <div style={{ 
            padding: 'var(--space-4)', 
            background: 'var(--bg-elevated)', 
            borderRadius: 'var(--radius-lg)',
            marginBottom: 'var(--space-4)'
          }}>
            <p style={{ fontSize: '0.875rem', marginBottom: 'var(--space-1)' }}>
              <strong>Current resume:</strong> {currentResume.filename}
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
              Uploaded {new Date(currentResume.uploadedAt).toLocaleDateString()}
            </p>
          </div>
        )}

        <div
          className="file-upload"
          style={{ borderColor: dragActive ? 'var(--primary-500)' : undefined }}
          onDrop={handleDrop}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="file-upload-icon">📎</div>
          <p className="file-upload-text">
            {uploading ? 'Uploading...' : 'Drop your resume here or click to browse'}
          </p>
          <p className="file-upload-hint">Supports PDF and TXT files</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            style={{ display: 'none' }}
            onChange={(e) => handleFile(e.target.files[0])}
          />
        </div>

        {error && (
          <p style={{ color: 'var(--danger-500)', fontSize: '0.875rem', marginTop: 'var(--space-3)' }}>
            {error}
          </p>
        )}

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default ResumeModal;
