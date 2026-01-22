// Job service - Fetches jobs from Adzuna API or falls back to mock data
import mockJobs from '../data/mockJobs.js';

const ADZUNA_API_BASE = 'https://api.adzuna.com/v1/api/jobs';

// Simple cache
let jobCache = {
  jobs: [],
  lastFetch: null,
  query: null,
  location: null,
  cacheExpiry: 5 * 60 * 1000 // 5 minutes
};

// Fetch jobs from Adzuna API
async function fetchJobsFromAPI(what = 'software developer', where = '', country = 'in', page = 1) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  
  if (!appId || !appKey) {
    console.log('⚠️  Adzuna API credentials not configured, using mock jobs');
    return null;
  }

  try {
    // Adzuna API format: /v1/api/jobs/{country}/search/{page}
    // Default to India (in), check if 'where' implies another country? 
    // For now, we'll stick to 'in' unless we want to parse the country from location string.
    
    const validCountry = ['in', 'us', 'gb', 'ca', 'au', 'de', 'fr'].includes(country) ? country : 'in';
    
    let url = `${ADZUNA_API_BASE}/${validCountry}/search/${page}?app_id=${appId}&app_key=${appKey}&results_per_page=50&content-type=application/json`;
    
    if (what) url += `&what=${encodeURIComponent(what)}`;
    if (where) url += `&where=${encodeURIComponent(where)}`;
    
    console.log(`📡 Fetching jobs from Adzuna API (${validCountry}): what="${what}", where="${where}"`);
    
    const response = await fetch(url);

    if (!response.ok) {
      console.error('Adzuna API error:', response.status, response.statusText);
      return null;
    }

    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
      console.log('No jobs found from Adzuna');
      return null;
    }

    console.log(`✅ Fetched ${data.results.length} jobs from Adzuna`);

    // Transform Adzuna response to our job format
    return data.results.map(job => ({
      id: job.id?.toString() || `adzuna-${Date.now()}-${Math.random()}`,
      title: job.title || 'Job Title',
      company: job.company?.display_name || 'Company',
      location: job.location?.display_name || where || 'Remote',
      description: cleanDescription(job.description) || 'No description available',
      jobType: mapContractType(job.contract_type, job.contract_time),
      workMode: detectWorkMode(job.title, job.description, job.location?.display_name),
      skills: extractSkills(job.description || '', job.title || ''),
      postedDate: job.created || new Date().toISOString(),
      applyUrl: job.redirect_url || `https://www.adzuna.com/details/${job.id}`,
      salary: formatSalary(job.salary_min, job.salary_max),
      source: 'adzuna',
      category: job.category?.label || 'IT Jobs'
    }));
  } catch (error) {
    console.error('Failed to fetch from Adzuna:', error.message);
    return null;
  }
}

// Clean HTML from description
function cleanDescription(desc) {
  if (!desc) return '';
  return desc
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 500);
}

// Map Adzuna contract type to our format
function mapContractType(contractType, contractTime) {
  if (!contractType && !contractTime) return 'full-time';
  
  const type = (contractType || '').toLowerCase();
  const time = (contractTime || '').toLowerCase();
  
  if (type.includes('contract') || type.includes('temporary')) return 'contract';
  if (time.includes('part')) return 'part-time';
  if (type.includes('intern')) return 'internship';
  
  return 'full-time';
}

// Detect work mode from job data
function detectWorkMode(title, description, location) {
  const text = `${title} ${description} ${location}`.toLowerCase();
  
  if (text.includes('remote') || text.includes('work from home') || text.includes('wfh')) {
    return 'remote';
  }
  if (text.includes('hybrid')) {
    return 'hybrid';
  }
  return 'on-site';
}

// Extract skills from job description
function extractSkills(description, title) {
  // Common tech skills to extract
  const techSkills = [
    'JavaScript', 'TypeScript', 'React', 'Angular', 'Vue', 'Node.js', 'Python', 
    'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin',
    'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'CI/CD', 'Git',
    'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'GraphQL', 'REST',
    'Machine Learning', 'AI', 'Data Science', 'DevOps', 'Agile', 'Scrum',
    'HTML', 'CSS', 'SASS', 'Tailwind', 'Next.js', 'Express', 'Django', 'Flask',
    'TensorFlow', 'PyTorch', 'SQL', 'NoSQL', 'Linux', 'Figma', '.NET', 'Spring'
  ];
  
  const text = `${description} ${title}`.toLowerCase();
  const foundSkills = techSkills.filter(skill => 
    text.includes(skill.toLowerCase())
  );
  
  // Return unique skills, max 8
  return [...new Set(foundSkills)].slice(0, 8);
}

// Format salary
function formatSalary(min, max) {
  if (!min && !max) return null;
  
  const formatNum = (n) => {
    if (n >= 1000) return `$${(n/1000).toFixed(0)}k`;
    return `$${n}`;
  };
  
  if (min && max) {
    return `${formatNum(min)} - ${formatNum(max)}`;
  }
  if (min) return `${formatNum(min)}+`;
  if (max) return `Up to ${formatNum(max)}`;
  return null;
}

// Get jobs - either from Adzuna API or mock data
export async function getJobsFromAPI(searchQuery = 'software developer', locationQuery = '') {
  // Check cache first - ONLY if query matches
  const now = Date.now();
  const isSameQuery = jobCache.query === searchQuery && jobCache.location === locationQuery;
  
  if (isSameQuery && jobCache.lastFetch && (now - jobCache.lastFetch) < jobCache.cacheExpiry && jobCache.jobs.length > 0) {
    console.log('📦 Using cached jobs');
    return jobCache.jobs;
  }

  // Try Adzuna API first
  const apiJobs = await fetchJobsFromAPI(searchQuery, locationQuery);
  
  if (apiJobs && apiJobs.length > 0) {
    // Update cache
    jobCache = {
      jobs: apiJobs,
      lastFetch: now,
      query: searchQuery,
      location: locationQuery,
      cacheExpiry: 5 * 60 * 1000
    };
    return apiJobs;
  }

  // Fallback to mock jobs
  console.log('📋 Using mock jobs as fallback');
  return mockJobs;
}

// Filter jobs based on criteria
export function filterJobs(jobs, filters = {}) {
  let filtered = [...jobs];
  
  // Title/Role search
  if (filters.title) {
    const searchTerm = filters.title.toLowerCase();
    filtered = filtered.filter(job => 
      job.title.toLowerCase().includes(searchTerm) ||
      job.company.toLowerCase().includes(searchTerm)
    );
  }
  
  // Skills filter (multi-select - job must have at least one matching skill)
  if (filters.skills && filters.skills.length > 0) {
    const searchSkills = filters.skills.map(s => s.toLowerCase());
    filtered = filtered.filter(job => 
      job.skills && job.skills.some(skill => 
        searchSkills.some(s => skill.toLowerCase().includes(s))
      )
    );
  }
  
  // Date posted filter
  if (filters.datePosted) {
    const now = new Date();
    let cutoffDate;
    
    switch (filters.datePosted) {
      case 'day':
        cutoffDate = new Date(now - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        cutoffDate = new Date(now - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        cutoffDate = new Date(now - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        cutoffDate = null;
    }
    
    if (cutoffDate) {
      filtered = filtered.filter(job => new Date(job.postedDate) >= cutoffDate);
    }
  }
  
  // Job type filter
  if (filters.jobType) {
    filtered = filtered.filter(job => job.jobType === filters.jobType);
  }
  
  // Work mode filter
  if (filters.workMode) {
    filtered = filtered.filter(job => job.workMode === filters.workMode);
  }
  
  // Location filter
  if (filters.location) {
    const locationTerm = filters.location.toLowerCase();
    filtered = filtered.filter(job => 
      job.location.toLowerCase().includes(locationTerm)
    );
  }
  
  return filtered;
}

// Legacy function for compatibility
export function getJobs(filters = {}) {
  return filterJobs(mockJobs, filters);
}

export function getJobById(id) {
  const strId = id?.toString();
  // Check cache first
  const cachedJob = jobCache.jobs.find(job => job.id?.toString() === strId);
  if (cachedJob) return cachedJob;
  
  // Fallback to mock jobs
  return mockJobs.find(job => job.id?.toString() === strId) || null;
}

export function getAllSkills() {
  const allJobs = jobCache.jobs.length > 0 ? jobCache.jobs : mockJobs;
  const skillSet = new Set();
  allJobs.forEach(job => {
    if (job.skills) {
      job.skills.forEach(skill => skillSet.add(skill));
    }
  });
  return Array.from(skillSet).sort();
}

export function getAllLocations() {
  const allJobs = jobCache.jobs.length > 0 ? jobCache.jobs : mockJobs;
  const locationSet = new Set();
  allJobs.forEach(job => {
    if (job.location) {
      locationSet.add(job.location);
    }
  });
  return Array.from(locationSet).sort();
}

// Set cached jobs (useful when jobs are fetched via routes)
export function setCachedJobs(jobs) {
  jobCache.jobs = jobs;
  jobCache.lastFetch = Date.now();
  // Note: we don't update query/location here as this might be from a custom manual override
}
