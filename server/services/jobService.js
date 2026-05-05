// Job service - Fetches jobs from Adzuna API or falls back to mock data
/*import mockJobs from '../data/mockJobs.js';

const ADZUNA_API_BASE = 'https://api.adzuna.com/v1/api/jobs';

// Simple cache
let jobCache = {
  jobs: [],
  lastFetch: null,
  query: null,
  location: null,
  country: null,
  cacheExpiry: 5 * 60 * 1000 // 5 minutes
};

// Map locations to country codes
const locationToCountry = {
  // US
  'usa': 'us', 'united states': 'us', 'america': 'us', 'new york': 'us', 'california': 'us',
  'texas': 'us', 'florida': 'us', 'chicago': 'us', 'san francisco': 'us', 'seattle': 'us',
  'boston': 'us', 'austin': 'us',
  // UK
  'uk': 'gb', 'united kingdom': 'gb', 'britain': 'gb', 'england': 'gb', 'london': 'gb',
  'manchester': 'gb', 'birmingham': 'gb',
  // Canada
  'canada': 'ca', 'toronto': 'ca', 'vancouver': 'ca', 'calgary': 'ca', 'montreal': 'ca',
  // India
  'india': 'in', 'bangalore': 'in', 'bengaluru': 'in', 'mumbai': 'in', 'delhi': 'in',
  'hyderabad': 'in', 'pune': 'in', 'chennai': 'in', 'kolkata': 'in', 'gurgaon': 'in',
  'noida': 'in', 'gurugram': 'in', 'ahmedabad': 'in', 'jaipur': 'in', 'kochi': 'in',
  // Australia
  'australia': 'au', 'sydney': 'au', 'melbourne': 'au', 'brisbane': 'au', 'perth': 'au',
  // Germany
  'germany': 'de', 'berlin': 'de', 'munich': 'de', 'hamburg': 'de',
  // France
  'france': 'fr', 'paris': 'fr', 'lyon': 'fr', 'marseille': 'fr',
  // Remote defaults to India
  'remote': 'in'
};

function getCountryFromLocation(where) {
  if (!where) return 'in';
  const location = where.toLowerCase().trim();
  return locationToCountry[location] || 'in';
}

// ─── Single Adzuna fetch ───────────────────────────────────────────────────
async function fetchFromAdzuna(what, where, countryCode, page = 1) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;

  if (!appId || !appKey) return null;

  const validCountry = ['in', 'us', 'gb', 'ca', 'au', 'de', 'fr'].includes(countryCode)
    ? countryCode : 'in';

  let url = `${ADZUNA_API_BASE}/${validCountry}/search/${page}`
    + `?app_id=${appId}&app_key=${appKey}`
    + `&results_per_page=50`
    + `&content-type=application/json`;

  if (what) url += `&what=${encodeURIComponent(what)}`;
  if (where) url += `&where=${encodeURIComponent(where)}`;

  console.log(`📡 Adzuna [${validCountry}] what="${what}" where="${where || 'any'}"`);

  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`Adzuna error: ${response.status} ${response.statusText}`);
      return null;
    }
    const data = await response.json();
    const results = data.results || [];
    console.log(`   → ${results.length} results`);
    return results.length > 0 ? results : null;
  } catch (err) {
    console.error('Adzuna fetch failed:', err.message);
    return null;
  }
}

// ─── Normalise a raw Adzuna job ────────────────────────────────────────────
function normaliseJob(job, fallbackLocation) {
  return {
    id: job.id?.toString() || `adzuna-${Date.now()}-${Math.random()}`,
    title: job.title || 'Job Title',
    company: job.company?.display_name || 'Company',
    location: job.location?.display_name || fallbackLocation || 'India',
    description: cleanDescription(job.description) || 'No description available',
    jobType: mapContractType(job.contract_type, job.contract_time),
    workMode: detectWorkMode(job.title, job.description, job.location?.display_name),
    skills: extractSkills(job.description || '', job.title || ''),
    postedDate: job.created || new Date().toISOString(),
    applyUrl: job.redirect_url || `https://www.adzuna.com/details/${job.id}`,
    salary: formatSalary(job.salary_min, job.salary_max),
    source: 'adzuna',
    category: job.category?.label || 'IT Jobs'
  };
}

// ─── Main fetch with multi-query strategy for India ───────────────────────
async function fetchJobsFromAPI(what = 'software developer', where = '', country = '', page = 1) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;

  if (!appId || !appKey) {
    console.log('⚠️  Adzuna credentials not set, using mock jobs');
    return null;
  }

  const countryCode = country || getCountryFromLocation(where) || 'in';

  // ── Strategy: try multiple search terms to maximise results ──────────────
  // Adzuna India has fewer listings so we broaden the net.
  const searchTerms = what && what !== 'software developer'
    ? [what]                           // user specified something — use it
    : [
        'software engineer',
        'developer',
        'software developer',
        'engineer',
        'IT',
        'data',
        'python',
        'java',
        'react',
        'fullstack'
      ];

  const seen = new Set();
  let allResults = [];

  for (const term of searchTerms) {
    if (allResults.length >= 150) break;

    // First try: with the given location/city
    let raw = await fetchFromAdzuna(term, where, countryCode, page);

    // Second try: if no results and we have a city, drop the city (broader)
    if (!raw && where) {
      raw = await fetchFromAdzuna(term, '', countryCode, page);
    }

    // Third try: if country was 'in' and still nothing, try without country filter via 'gb' fallback
    // (Adzuna India endpoint is thin — skip and show mocks instead)

    if (raw) {
      for (const job of raw) {
        if (!seen.has(job.id?.toString())) {
          seen.add(job.id?.toString());
          allResults.push(normaliseJob(job, where || 'India'));
        }
      }
    }
  }

  if (allResults.length === 0) {
    console.log('⚠️  Adzuna returned 0 jobs — falling back to mock data');
    return null;
  }

  console.log(`✅ Total unique jobs fetched: ${allResults.length}`);
  return allResults;
}

// ─── Helpers ──────────────────────────────────────────────────────────────

function cleanDescription(desc) {
  if (!desc) return '';
  return desc
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 500);
}

function mapContractType(contractType, contractTime) {
  if (!contractType && !contractTime) return 'full-time';
  const type = (contractType || '').toLowerCase();
  const time = (contractTime || '').toLowerCase();
  if (type.includes('contract') || type.includes('temporary')) return 'contract';
  if (time.includes('part')) return 'part-time';
  if (type.includes('intern')) return 'internship';
  return 'full-time';
}

function detectWorkMode(title, description, location) {
  const text = `${title} ${description} ${location}`.toLowerCase();
  if (text.includes('remote') || text.includes('work from home') || text.includes('wfh')) return 'remote';
  if (text.includes('hybrid')) return 'hybrid';
  return 'on-site';
}

function extractSkills(description, title) {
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
  return [...new Set(techSkills.filter(s => text.includes(s.toLowerCase())))].slice(0, 8);
}

const countryToCurrency = {
  us: { symbol: '$' }, gb: { symbol: '£' }, ca: { symbol: 'C$' },
  au: { symbol: 'A$' }, in: { symbol: '₹' }, de: { symbol: '€' },
  fr: { symbol: '€' }, default: { symbol: '$' }
};

function formatSalary(min, max, country = 'in') {
  const { symbol } = countryToCurrency[country] || countryToCurrency.default;
  if (!min && !max) return null;
  const fmt = n => n >= 1000000 ? `${(n/1000000).toFixed(1)}M`
    : n >= 100000 ? `${(n/100000).toFixed(1)}L`
    : n >= 1000 ? `${(n/1000).toFixed(0)}k`
    : String(n);
  if (min && max) return `${symbol}${fmt(min)} - ${symbol}${fmt(max)}`;
  if (min) return `${symbol}${fmt(min)}+`;
  if (max) return `Up to ${symbol}${fmt(max)}`;
  return null;
}

// ─── Public API ───────────────────────────────────────────────────────────

export async function getJobsFromAPI(searchQuery = 'software developer', locationQuery = '', countryCode = '') {
  const now = Date.now();
  const isSameQuery = jobCache.query === searchQuery
    && jobCache.location === locationQuery
    && jobCache.country === countryCode;

  if (isSameQuery && jobCache.lastFetch && (now - jobCache.lastFetch) < jobCache.cacheExpiry && jobCache.jobs.length > 0) {
    console.log('📦 Using cached jobs');
    return jobCache.jobs;
  }

  const apiJobs = await fetchJobsFromAPI(searchQuery, locationQuery, countryCode);

  if (apiJobs && apiJobs.length > 0) {
    jobCache = { jobs: apiJobs, lastFetch: now, query: searchQuery, location: locationQuery, country: countryCode, cacheExpiry: 5 * 60 * 1000 };
    return apiJobs;
  }

  console.log('📋 Using mock jobs as fallback');
  return mockJobs;
}

export function filterJobs(jobs, filters = {}) {
  let filtered = [...jobs];

  if (filters.title) {
    const s = filters.title.toLowerCase();
    filtered = filtered.filter(j => j.title.toLowerCase().includes(s) || j.company.toLowerCase().includes(s));
  }

  if (filters.skills && filters.skills.length > 0) {
    const ss = filters.skills.map(s => s.toLowerCase());
    filtered = filtered.filter(j => j.skills && j.skills.some(sk => ss.some(s => sk.toLowerCase().includes(s))));
  }

  if (filters.datePosted) {
    const now = new Date();
    const cutoff = filters.datePosted === 'day' ? new Date(now - 86400000)
      : filters.datePosted === 'week' ? new Date(now - 7 * 86400000)
      : filters.datePosted === 'month' ? new Date(now - 30 * 86400000)
      : null;
    if (cutoff) filtered = filtered.filter(j => new Date(j.postedDate) >= cutoff);
  }

  if (filters.jobType) filtered = filtered.filter(j => j.jobType === filters.jobType);
  if (filters.workMode) filtered = filtered.filter(j => j.workMode === filters.workMode);

  if (filters.location) {
    const loc = filters.location.toLowerCase();
    filtered = filtered.filter(j => j.location.toLowerCase().includes(loc));
  }

  return filtered;
}

// Legacy
export function getJobs(filters = {}) { return filterJobs(mockJobs, filters); }

export function getJobById(id) {
  const strId = id?.toString();
  return jobCache.jobs.find(j => j.id?.toString() === strId)
    || mockJobs.find(j => j.id?.toString() === strId)
    || null;
}

export function getAllSkills() {
  const jobs = jobCache.jobs.length > 0 ? jobCache.jobs : mockJobs;
  const s = new Set();
  jobs.forEach(j => j.skills?.forEach(sk => s.add(sk)));
  return Array.from(s).sort();
}

export function getAllLocations() {
  const jobs = jobCache.jobs.length > 0 ? jobCache.jobs : mockJobs;
  const s = new Set();
  jobs.forEach(j => j.location && s.add(j.location));
  return Array.from(s).sort();
}

export function getCountries() {
  return [
    { code: 'in', name: '🇮🇳 India', fullName: 'India' },
    { code: 'us', name: '🇺🇸 USA', fullName: 'United States' },
    { code: 'gb', name: '🇬🇧 UK', fullName: 'United Kingdom' },
    { code: 'ca', name: '🇨🇦 Canada', fullName: 'Canada' },
    { code: 'au', name: '🇦🇺 Australia', fullName: 'Australia' },
    { code: 'de', name: '🇩🇪 Germany', fullName: 'Germany' },
    { code: 'fr', name: '🇫🇷 France', fullName: 'France' },
  ];
}

export function setCachedJobs(jobs) {
  jobCache.jobs = jobs;
  jobCache.lastFetch = Date.now();
}
*/
import mockJobs from '../data/mockJobs.js';
 
const ADZUNA_API_BASE = 'https://api.adzuna.com/v1/api/jobs';
 
// Simple cache
let jobCache = {
  jobs: [],
  lastFetch: null,
  query: null,
  location: null,
  country: null,
  cacheExpiry: 5 * 60 * 1000 // 5 minutes
};
 
// Map locations to country codes
const locationToCountry = {
  // US
  'usa': 'us', 'united states': 'us', 'america': 'us', 'new york': 'us', 'california': 'us',
  'texas': 'us', 'florida': 'us', 'chicago': 'us', 'san francisco': 'us', 'seattle': 'us',
  'boston': 'us', 'austin': 'us',
  // UK
  'uk': 'gb', 'united kingdom': 'gb', 'britain': 'gb', 'england': 'gb', 'london': 'gb',
  'manchester': 'gb', 'birmingham': 'gb',
  // Canada
  'canada': 'ca', 'toronto': 'ca', 'vancouver': 'ca', 'calgary': 'ca', 'montreal': 'ca',
  // India
  'india': 'in', 'bangalore': 'in', 'bengaluru': 'in', 'mumbai': 'in', 'delhi': 'in',
  'hyderabad': 'in', 'pune': 'in', 'chennai': 'in', 'kolkata': 'in', 'gurgaon': 'in',
  'noida': 'in', 'gurugram': 'in', 'ahmedabad': 'in', 'jaipur': 'in', 'kochi': 'in',
  // Australia
  'australia': 'au', 'sydney': 'au', 'melbourne': 'au', 'brisbane': 'au', 'perth': 'au',
  // Germany
  'germany': 'de', 'berlin': 'de', 'munich': 'de', 'hamburg': 'de',
  // France
  'france': 'fr', 'paris': 'fr', 'lyon': 'fr', 'marseille': 'fr',
  // Remote defaults to India
  'remote': 'in'
};
 
function getCountryFromLocation(where) {
  if (!where) return 'in';
  const location = where.toLowerCase().trim();
  return locationToCountry[location] || 'in';
}
 
// ─── Single Adzuna fetch ───────────────────────────────────────────────────
async function fetchFromAdzuna(what, where, countryCode, page = 1) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
 
  if (!appId || !appKey) return null;
 
  const validCountry = ['in', 'us', 'gb', 'ca', 'au', 'de', 'fr'].includes(countryCode)
    ? countryCode : 'in';
 
  let url = `${ADZUNA_API_BASE}/${validCountry}/search/${page}`
    + `?app_id=${appId}&app_key=${appKey}`
    + `&results_per_page=50`
    + `&content-type=application/json`;
 
  if (what) url += `&what=${encodeURIComponent(what)}`;
  if (where) url += `&where=${encodeURIComponent(where)}`;
 
  console.log(`📡 Adzuna [${validCountry}] what="${what}" where="${where || 'any'}"`);
 
  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`Adzuna error: ${response.status} ${response.statusText}`);
      return null;
    }
    const data = await response.json();
    const results = data.results || [];
    console.log(`   → ${results.length} results`);
    return results.length > 0 ? results : null;
  } catch (err) {
    console.error('Adzuna fetch failed:', err.message);
    return null;
  }
}
 
// ─── Normalise a raw Adzuna job ────────────────────────────────────────────
function normaliseJob(job, fallbackLocation) {
  return {
    id: job.id?.toString() || `adzuna-${Date.now()}-${Math.random()}`,
    title: job.title || 'Job Title',
    company: job.company?.display_name || 'Company',
    location: job.location?.display_name || fallbackLocation || 'India',
    description: cleanDescription(job.description) || 'No description available',
    jobType: mapContractType(job.contract_type, job.contract_time),
    workMode: detectWorkMode(job.title, job.description, job.location?.display_name),
    skills: extractSkills(job.description || '', job.title || ''),
    postedDate: job.created || new Date().toISOString(),
    applyUrl: job.redirect_url || `https://www.adzuna.com/details/${job.id}`,
    salary: formatSalary(job.salary_min, job.salary_max),
    source: 'adzuna',
    category: job.category?.label || 'IT Jobs'
  };
}
 
// ─── Main fetch with multi-query strategy for India ───────────────────────
async function fetchJobsFromAPI(what = 'software developer', where = '', country = '', page = 1) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
 
  if (!appId || !appKey) {
    console.log('⚠️  Adzuna credentials not set, using mock jobs');
    return null;
  }
 
  const countryCode = country || getCountryFromLocation(where) || 'in';
 
  // ── Strategy: try multiple search terms to maximise results ──────────────
  // Adzuna India has fewer listings so we broaden the net.
  const searchTerms = what && what !== 'software developer'
    ? [what]                           // user specified something — use it
    : [
        'software engineer',
        'developer',
        'software developer',
        'engineer',
        'IT',
        'data',
        'python',
        'java',
        'react',
        'fullstack'
      ];
 
  const seen = new Set();
  let allResults = [];
 
  for (const term of searchTerms) {
    if (allResults.length >= 150) break;
 
    // First try: with the given location/city
    let raw = await fetchFromAdzuna(term, where, countryCode, page);
 
    // Second try: if no results and we have a city, drop the city (broader)
    if (!raw && where) {
      raw = await fetchFromAdzuna(term, '', countryCode, page);
    }
 
    // Third try: if country was 'in' and still nothing, try without country filter via 'gb' fallback
    // (Adzuna India endpoint is thin — skip and show mocks instead)
 
    if (raw) {
      for (const job of raw) {
        if (!seen.has(job.id?.toString())) {
          seen.add(job.id?.toString());
          allResults.push(normaliseJob(job, where || 'India'));
        }
      }
    }
  }
 
  if (allResults.length === 0) {
    console.log('⚠️  Adzuna returned 0 jobs — falling back to mock data');
    return null;
  }
 
  console.log(`✅ Total unique jobs fetched: ${allResults.length}`);
  return allResults;
}
 
// ─── Helpers ──────────────────────────────────────────────────────────────
 
function cleanDescription(desc) {
  if (!desc) return '';
  return desc
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 500);
}
 
function mapContractType(contractType, contractTime) {
  if (!contractType && !contractTime) return 'full-time';
  const type = (contractType || '').toLowerCase();
  const time = (contractTime || '').toLowerCase();
  if (type.includes('contract') || type.includes('temporary')) return 'contract';
  if (time.includes('part')) return 'part-time';
  if (type.includes('intern')) return 'internship';
  return 'full-time';
}
 
function detectWorkMode(title, description, location) {
  const text = `${title} ${description} ${location}`.toLowerCase();
  if (text.includes('remote') || text.includes('work from home') || text.includes('wfh')) return 'remote';
  if (text.includes('hybrid')) return 'hybrid';
  return 'on-site';
}
 
function extractSkills(description, title) {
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
  return [...new Set(techSkills.filter(s => text.includes(s.toLowerCase())))].slice(0, 8);
}
 
const countryToCurrency = {
  us: { symbol: '$' }, gb: { symbol: '£' }, ca: { symbol: 'C$' },
  au: { symbol: 'A$' }, in: { symbol: '₹' }, de: { symbol: '€' },
  fr: { symbol: '€' }, default: { symbol: '$' }
};
 
function formatSalary(min, max, country = 'in') {
  const { symbol } = countryToCurrency[country] || countryToCurrency.default;
  if (!min && !max) return null;
  const fmt = n => n >= 1000000 ? `${(n/1000000).toFixed(1)}M`
    : n >= 100000 ? `${(n/100000).toFixed(1)}L`
    : n >= 1000 ? `${(n/1000).toFixed(0)}k`
    : String(n);
  if (min && max) return `${symbol}${fmt(min)} - ${symbol}${fmt(max)}`;
  if (min) return `${symbol}${fmt(min)}+`;
  if (max) return `Up to ${symbol}${fmt(max)}`;
  return null;
}
 
// ─── Public API ───────────────────────────────────────────────────────────
 
export async function getJobsFromAPI(searchQuery = 'software developer', locationQuery = '', countryCode = '') {
  const now = Date.now();
  const isSameQuery = jobCache.query === searchQuery
    && jobCache.location === locationQuery
    && jobCache.country === countryCode;
 
  if (isSameQuery && jobCache.lastFetch && (now - jobCache.lastFetch) < jobCache.cacheExpiry && jobCache.jobs.length > 0) {
    console.log('📦 Using cached jobs');
    return jobCache.jobs;
  }
 
  const apiJobs = await fetchJobsFromAPI(searchQuery, locationQuery, countryCode);
 
  if (apiJobs && apiJobs.length > 0) {
    jobCache = { jobs: apiJobs, lastFetch: now, query: searchQuery, location: locationQuery, country: countryCode, cacheExpiry: 5 * 60 * 1000 };
    return apiJobs;
  }
 
  console.log('📋 Using mock jobs as fallback');
  return mockJobs;
}
 
export function filterJobs(jobs, filters = {}) {
  let filtered = [...jobs];
 
  if (filters.title) {
    const s = filters.title.toLowerCase();
    filtered = filtered.filter(j => j.title.toLowerCase().includes(s) || j.company.toLowerCase().includes(s));
  }
 
  if (filters.skills && filters.skills.length > 0) {
    const ss = filters.skills.map(s => s.toLowerCase());
    filtered = filtered.filter(j => j.skills && j.skills.some(sk => ss.some(s => sk.toLowerCase().includes(s))));
  }
 
  if (filters.datePosted) {
    const now = new Date();
    const cutoff = filters.datePosted === 'day' ? new Date(now - 86400000)
      : filters.datePosted === 'week' ? new Date(now - 7 * 86400000)
      : filters.datePosted === 'month' ? new Date(now - 30 * 86400000)
      : null;
    if (cutoff) filtered = filtered.filter(j => new Date(j.postedDate) >= cutoff);
  }
 
  if (filters.jobType) filtered = filtered.filter(j => j.jobType === filters.jobType);
  if (filters.workMode) filtered = filtered.filter(j => j.workMode === filters.workMode);
 
  if (filters.location) {
    const loc = filters.location.toLowerCase();
    filtered = filtered.filter(j => j.location.toLowerCase().includes(loc));
  }
 
  return filtered;
}
 
// Legacy
export function getJobs(filters = {}) { return filterJobs(mockJobs, filters); }
 
export function getJobById(id) {
  const strId = id?.toString();
  return jobCache.jobs.find(j => j.id?.toString() === strId)
    || mockJobs.find(j => j.id?.toString() === strId)
    || null;
}
 
export function getAllSkills() {
  const jobs = jobCache.jobs.length > 0 ? jobCache.jobs : mockJobs;
  const s = new Set();
  jobs.forEach(j => j.skills?.forEach(sk => s.add(sk)));
  return Array.from(s).sort();
}
 
export function getAllLocations() {
  const jobs = jobCache.jobs.length > 0 ? jobCache.jobs : mockJobs;
  const s = new Set();
  jobs.forEach(j => j.location && s.add(j.location));
  return Array.from(s).sort();
}
 
export function getCountries() {
  return [
    { code: 'in', name: '🇮🇳 India', fullName: 'India' },
    { code: 'us', name: '🇺🇸 USA', fullName: 'United States' },
    { code: 'gb', name: '🇬🇧 UK', fullName: 'United Kingdom' },
    { code: 'ca', name: '🇨🇦 Canada', fullName: 'Canada' },
    { code: 'au', name: '🇦🇺 Australia', fullName: 'Australia' },
    { code: 'de', name: '🇩🇪 Germany', fullName: 'Germany' },
    { code: 'fr', name: '🇫🇷 France', fullName: 'France' },
  ];
}
 
export function setCachedJobs(jobs) {
  jobCache.jobs = jobs;
  jobCache.lastFetch = Date.now();
}