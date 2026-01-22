// Redis storage using Upstash
import { Redis } from '@upstash/redis';

let redis = null;

export function initRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  
  // Check if credentials exist and look valid
  if (!url || !token || 
      url.includes('your_') || url.includes('xyz.com') ||
      token.includes('your_') || token === 'your_upstash_token_here') {
    console.log('⚠️  Redis not configured (invalid or missing credentials), using in-memory fallback');
    return null;
  }
  
  try {
    redis = new Redis({ url, token });
    console.log('✅ Redis connected');
    return redis;
  } catch (error) {
    console.log('⚠️  Redis connection failed, using in-memory fallback:', error.message);
    return null;
  }
}

// Fallback in-memory storage when Redis is not available
const memoryStore = {
  resume: null,
  applications: [],
  matchScores: new Map()
};

// Resume operations
export async function saveResume(resumeData) {
  if (redis) {
    await redis.set('user:resume', JSON.stringify(resumeData));
  } else {
    memoryStore.resume = resumeData;
  }
}

export async function getResume() {
  if (redis) {
    const data = await redis.get('user:resume');
    return data ? (typeof data === 'string' ? JSON.parse(data) : data) : null;
  }
  return memoryStore.resume;
}

// Application operations
export async function saveApplication(application) {
  if (redis) {
    const apps = await getApplications();
    apps.push(application);
    await redis.set('user:applications', JSON.stringify(apps));
  } else {
    memoryStore.applications.push(application);
  }
}

export async function getApplications() {
  if (redis) {
    const data = await redis.get('user:applications');
    return data ? (typeof data === 'string' ? JSON.parse(data) : data) : [];
  }
  return memoryStore.applications;
}

export async function updateApplication(applicationId, updates) {
  const apps = await getApplications();
  const index = apps.findIndex(app => app.id === applicationId);
  
  if (index === -1) return null;
  
  apps[index] = { ...apps[index], ...updates };
  
  if (redis) {
    await redis.set('user:applications', JSON.stringify(apps));
  } else {
    memoryStore.applications = apps;
  }
  
  return apps[index];
}

// Match score cache operations
export async function saveMatchScores(scores) {
  if (redis) {
    await redis.set('user:matchScores', JSON.stringify(scores), { ex: 3600 }); // 1 hour TTL
  } else {
    // scores is an object like { jobId: { score, reasons } }
    Object.entries(scores).forEach(([jobId, score]) => {
      memoryStore.matchScores.set(jobId, score);
    });
  }
}

export async function getMatchScores() {
  if (redis) {
    const data = await redis.get('user:matchScores');
    return data ? (typeof data === 'string' ? JSON.parse(data) : data) : null;
  }
  return Object.fromEntries(memoryStore.matchScores);
}

export async function clearMatchScores() {
  if (redis) {
    await redis.del('user:matchScores');
  } else {
    memoryStore.matchScores.clear();
  }
}

export { redis };
