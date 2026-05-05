// Main server entry point
import Fastify from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import { config } from 'dotenv';
import { initRedis } from './storage/redisStore.js';
import { initGemini } from './services/matchService.js';
/*import path from "path";
import { fileURLToPath } from "url";
*/
import jobRoutes from './routes/jobs.js';
import resumeRoutes from './routes/resume.js';
import applicationRoutes from './routes/applications.js';
import chatRoutes from './routes/chat.js';

config()
const fastify = Fastify({
  logger: true
});

// Determine allowed origins based on environment
const getAllowedOrigins = () => {
  if (process.env.NODE_ENV === 'production') {
    // In production, only allow specific deployed frontend URL
    const prodUrl = process.env.FRONTEND_URL || 'https://ai-powered-job-tracker-with-smart-m.vercel.app';
    return [prodUrl];
  }
  // In development, allow localhost
  return ['http://localhost:3000', 'http://localhost:3001'];
};

// Register plugins
await fastify.register(cors, {
  origin: getAllowedOrigins(),
  credentials: true
});

await fastify.register(multipart, {
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max file size
  }
});

// Initialize services
initRedis();
initGemini();

// Register routes
await fastify.register(jobRoutes);
await fastify.register(resumeRoutes);
await fastify.register(applicationRoutes);
await fastify.register(chatRoutes);

// Health check
fastify.get('/api/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Start server
const PORT = process.env.PORT || 3001;

try {
  await fastify.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`
🚀 AI Job Portal Server running!
   
   Local:   http://localhost:${PORT}
   Health:  http://localhost:${PORT}/api/health
   
   Endpoints:
   - GET  /api/jobs          - List jobs with filters
   - GET  /api/jobs/:id      - Get single job
   - POST /api/jobs/match    - Calculate match scores
   - GET  /api/jobs/best-matches - Get top matches
   - POST /api/resume/upload - Upload resume
   - GET  /api/resume        - Get resume info
   - POST /api/applications  - Track application
   - GET  /api/applications  - List applications
   - PUT  /api/applications/:id - Update status
   - POST /api/chat          - AI chat
  `);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}

  /*    const __dirname = path.dirname(fileURLToPath(import.meta.url));

      app.register(require('@fastify/static'), {
        root: path.join(__dirname, '../client/dist'),
      });

      app.get('/', async (req, reply) => {
        return reply.sendFile('index.html');
      });
*/