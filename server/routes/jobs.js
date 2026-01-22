// Jobs routes - Fetches from Adzuna API with AI matching
import { getJobsFromAPI, filterJobs, getJobById, getAllSkills, getAllLocations, setCachedJobs } from '../services/jobService.js';
import { calculateBatchMatchScores } from '../services/matchService.js';
import { getResume } from '../storage/redisStore.js';
import { saveMatchScores, getMatchScores } from '../storage/redisStore.js';

export default async function jobRoutes(fastify) {
  // Get all jobs with optional filters
  fastify.get('/api/jobs', async (request) => {
    const { title, skills, datePosted, jobType, workMode, location, matchScore, query } = request.query;
    
    // Fetch jobs from API (uses cache if available)
    const searchQuery = query || title || 'software developer';
    // Pass location (city/region) to help fine-tune the search
    let jobs = await getJobsFromAPI(searchQuery, location);
    
    // Store in cache for other endpoints
    setCachedJobs(jobs);
    
    // Apply filters (only if they weren't used as the primary search)
    const filters = {};
    // Only filter by title locally if it wasn't the API query
    if (title && title !== searchQuery) filters.title = title;
    
    if (skills) filters.skills = skills.split(',');
    if (datePosted) filters.datePosted = datePosted;
    if (jobType) filters.jobType = jobType;
    if (workMode) filters.workMode = workMode;
    // Only filter by location locally if it wasn't passed to API
    if (location && location !== location) filters.location = location; // Logic: if passed to API, trust API
    
    // Actually, simply: don't filter by location if we passed it to API
    // The previous line was buggy logic. Let's fix:
    if (location && !jobs.length) filters.location = location; // Only filter if we aren't using API results? No.
    
    // Correct logic:
    // If we passed `location` to getJobsFromAPI, Adzuna handled it.
    // If we didn't pass it (e.g. mock data fallback or complex query), we might need it.
    // But since we always pass it now, we should skip strict local filtering for location to avoid "Bangalore" vs "Bengaluru" mismatches.
    
    jobs = filterJobs(jobs, {
      ...filters,
      // Pass title/location only if we want strict filtering. 
      // If we want to rely on the API's fuzzy match, exclude them from local filters.
      title: (title && title !== searchQuery) ? title : undefined,
      location: undefined // We trust the API or want to show all results from the location search
    });
    
    // Get cached match scores if available
    const cachedScores = await getMatchScores();
    
    // Attach match scores to jobs
    if (cachedScores && Object.keys(cachedScores).length > 0) {
      jobs = jobs.map(job => ({
        ...job,
        matchScore: cachedScores[job.id]?.score || null,
        matchReasons: cachedScores[job.id]?.reasons || []
      }));
      
      // Filter by match score if requested
      if (matchScore) {
        if (matchScore === 'high') {
          jobs = jobs.filter(job => job.matchScore && job.matchScore > 70);
        } else if (matchScore === 'medium') {
          jobs = jobs.filter(job => job.matchScore && job.matchScore >= 40 && job.matchScore <= 70);
        }
      }
      
      // Sort by match score if scores exist
      jobs.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    }
    
    return { jobs, total: jobs.length };
  });
  
  // Search jobs with specific query
  fastify.get('/api/jobs/search', async (request) => {
    const { q, page = 1 } = request.query;
    const searchQuery = q || 'software developer';
    
    const jobs = await getJobsFromAPI(searchQuery);
    setCachedJobs(jobs);
    
    return { jobs, total: jobs.length, query: searchQuery };
  });
  
  // Get single job by ID
  fastify.get('/api/jobs/:id', async (request) => {
    const job = getJobById(request.params.id);
    if (!job) {
      return { error: 'Job not found' };
    }
    return job;
  });
  
  // Calculate match scores for all jobs using Gemini AI
  // Using GET to avoid empty body issues
  fastify.get('/api/jobs/match', async () => {
    return calculateMatchesHandler();
  });
  
  // Also support POST for compatibility
  fastify.post('/api/jobs/match', { 
    config: { rawBody: true },
    preHandler: async (request, reply) => {
      // Allow empty body
      if (!request.body) {
        request.body = {};
      }
    }
  }, async () => {
    return calculateMatchesHandler();
  });
  
  // Shared handler for match calculation
  async function calculateMatchesHandler() {
    const resume = await getResume();
    
    if (!resume) {
      return { error: 'No resume uploaded. Please upload a resume first.' };
    }
    
    // Get current jobs from cache or fetch new ones
    let jobs = await getJobsFromAPI('software developer');
    
    console.log(`🤖 Calculating AI match scores for ${jobs.length} jobs...`);
    
    // Calculate match scores
    const scores = await calculateBatchMatchScores(resume.text, jobs);
    
    // Cache the scores in Redis
    await saveMatchScores(scores);
    
    console.log(`✅ Match scores calculated for ${Object.keys(scores).length} jobs`);
    
    return { 
      success: true, 
      matchedJobs: Object.keys(scores).length,
      message: 'Match scores calculated successfully'
    };
  }
  
  // Get best matches (top 8 highest scoring jobs)
  fastify.get('/api/jobs/best-matches', async () => {
    const cachedScores = await getMatchScores();
    
    if (!cachedScores || Object.keys(cachedScores).length === 0) {
      return { jobs: [], message: 'No match scores available. Upload a resume and click Calculate Matches.' };
    }
    
    let jobs = await getJobsFromAPI('software developer');
    
    // Attach and sort by match scores
    jobs = jobs.map(job => ({
      ...job,
      matchScore: cachedScores[job.id]?.score || 0,
      matchReasons: cachedScores[job.id]?.reasons || []
    }));
    
    // Sort by score and take top 8
    jobs.sort((a, b) => b.matchScore - a.matchScore);
    const bestMatches = jobs.slice(0, 8);
    
    return { jobs: bestMatches };
  });
  
  // Get available skills for filter dropdown
  fastify.get('/api/jobs/skills', async () => {
    return { skills: getAllSkills() };
  });
  
  // Get available locations for filter dropdown
  fastify.get('/api/jobs/locations', async () => {
    return { locations: getAllLocations() };
  });
}
