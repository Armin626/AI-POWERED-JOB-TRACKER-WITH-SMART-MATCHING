// Jobs routes - Fetches from Adzuna API with AI matching
import { getJobsFromAPI, filterJobs, getJobById, getAllSkills, getAllLocations, getCountries, setCachedJobs } from '../services/jobService.js';
import { calculateBatchMatchScores } from '../services/matchService.js';
import { getResume } from '../storage/redisStore.js';
import { saveMatchScores, getMatchScores } from '../storage/redisStore.js';

export default async function jobRoutes(fastify) {
  // Get all jobs with optional filters
  fastify.get('/api/jobs', async (request, reply) => {
    try {
      console.log('API /jobs called');
      const { title, skills, datePosted, jobType, workMode, location, country, matchScore, query, salaryMin, salaryMax, experience } = request.query;
      
      // Fetch jobs from API (uses cache if available)
      const searchQuery = query || title || 'software developer';
      console.log('Fetching jobs for query:', searchQuery);
      let jobs = await getJobsFromAPI(searchQuery, location, country);
      console.log('Got jobs count:', jobs.length);
      
      // Return the fetched jobs
      const response = { jobs: jobs || [], total: jobs?.length || 0 };
      console.log('Returning response with', response.total, 'jobs');
      return response;
    } catch (error) {
      console.error('❌ Error in /api/jobs route:', error);
      return reply.status(500).send({ error: error.message });
    }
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
    
    // Get current jobs - try to fetch with broader queries
    let jobs = [];
    
    // Try multiple search queries for better coverage
    const searchQueries = ['software developer', 'engineer', 'developer', 'programmer', 'it'];
    
    for (const query of searchQueries) {
      try {
        const results = await getJobsFromAPI(query);
        if (results && results.length > 0) {
          jobs = [...jobs, ...results];
          // Deduplicate by job id
          jobs = Array.from(new Map(jobs.map(j => [j.id, j])).values());
          console.log(`Fetched ${results.length} jobs for query "${query}", total: ${jobs.length}`);
          if (jobs.length >= 150) break; // Stop if we have enough
        }
      } catch (e) {
        console.log(`Failed to fetch for query "${query}":`, e.message);
      }
    }
    
    if (jobs.length === 0) {
      jobs = await getJobsFromAPI('software developer');
    }
    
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
  
  // Get available countries for filter dropdown
  fastify.get('/api/jobs/countries', async () => {
    return { countries: getCountries() };
  });
}
