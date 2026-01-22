// Application tracking routes
import { saveApplication, getApplications, updateApplication } from '../storage/redisStore.js';
import { getJobById } from '../services/jobService.js';

// Generate unique ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export default async function applicationRoutes(fastify) {
  // Save new application
  fastify.post('/api/applications', async (request) => {
    const { jobId, status } = request.body;
    
    if (!jobId) {
      return { error: 'Job ID is required' };
    }
    
    const job = getJobById(jobId);
    if (!job) {
      return { error: 'Job not found' };
    }
    
    // Check if already applied
    const existing = await getApplications();
    const alreadyApplied = existing.find(app => app.jobId === jobId);
    
    if (alreadyApplied) {
      return { 
        error: 'Already tracked', 
        application: alreadyApplied 
      };
    }
    
    const application = {
      id: generateId(),
      jobId,
      jobTitle: job.title,
      company: job.company,
      location: job.location,
      status: status || 'applied',
      appliedAt: new Date().toISOString(),
      statusHistory: [
        {
          status: status || 'applied',
          timestamp: new Date().toISOString()
        }
      ]
    };
    
    await saveApplication(application);
    
    return { success: true, application };
  });
  
  // Get all applications
  fastify.get('/api/applications', async (request) => {
    const { status } = request.query;
    let applications = await getApplications();
    
    // Filter by status if provided
    if (status && status !== 'all') {
      applications = applications.filter(app => app.status === status);
    }
    
    // Sort by most recent first
    applications.sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
    
    return { applications, total: applications.length };
  });
  
  // Update application status
  fastify.put('/api/applications/:id', async (request) => {
    const { id } = request.params;
    const { status } = request.body;
    
    const validStatuses = ['applied', 'interview', 'offer', 'rejected'];
    if (!validStatuses.includes(status)) {
      return { error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` };
    }
    
    const applications = await getApplications();
    const app = applications.find(a => a.id === id);
    
    if (!app) {
      return { error: 'Application not found' };
    }
    
    // Add to status history
    const statusHistory = [...(app.statusHistory || []), {
      status,
      timestamp: new Date().toISOString()
    }];
    
    const updated = await updateApplication(id, { status, statusHistory });
    
    return { success: true, application: updated };
  });
  
  // Get application by ID
  fastify.get('/api/applications/:id', async (request) => {
    const { id } = request.params;
    const applications = await getApplications();
    const app = applications.find(a => a.id === id);
    
    if (!app) {
      return { error: 'Application not found' };
    }
    
    return app;
  });
}
