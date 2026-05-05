// API service for backend communication

const getAPIBase = () => {
  // In production, use the env var (set VITE_API_URL on your host)
  if (import.meta.env.PROD) {
    //target: 'http://localhost:3001',
    return import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
  }
  // In development, use a relative path so Vite's proxy handles it (no CORS issues)
  return '/api';
};

const API_BASE = getAPIBase();

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
}

// Jobs API
export const jobsApi = {
  getJobs: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        if (Array.isArray(value)) {
          params.set(key, value.join(','));
        } else {
          params.set(key, value);
        }
      }
    });
    return request(`/jobs?${params}`);
  },

  getJob: (id) => request(`/jobs/${id}`),

  calculateMatches: () => request('/jobs/match', { method: 'GET' }),

  getBestMatches: () => request('/jobs/best-matches'),

  getSkills: () => request('/jobs/skills'),

  getLocations: () => request('/jobs/locations'),

  getCountries: () => request('/jobs/countries'),
};

// Resume API
export const resumeApi = {
  upload: async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE}/resume/upload`, {
      method: 'POST',
      body: formData,
    });

    return response.json();
  },

  get: () => request('/resume'),

  delete: () => request('/resume', { method: 'DELETE' }),
};

// Applications API
export const applicationsApi = {
  getAll: (status) => {
    const params = status && status !== 'all' ? `?status=${status}` : '';
    return request(`/applications${params}`);
  },

  create: (jobId, status = 'applied') =>
    request('/applications', {
      method: 'POST',
      body: JSON.stringify({ jobId, status }),
    }),

  updateStatus: (id, status) =>
    request(`/applications/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
};

// Chat API
export const chatApi = {
  send: (message) =>
    request('/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};


