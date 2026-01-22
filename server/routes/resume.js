// Resume routes
import { uploadResume, getCurrentResume } from '../services/resumeService.js';
import { clearMatchScores } from '../storage/redisStore.js';

export default async function resumeRoutes(fastify) {
  // Upload resume
  fastify.post('/api/resume/upload', async (request) => {
    try {
      const file = await request.file();
      
      if (!file) {
        return { error: 'No file uploaded' };
      }
      
      // Validate file type
      const allowedTypes = ['application/pdf', 'text/plain'];
      if (!allowedTypes.includes(file.mimetype)) {
        return { error: 'Invalid file type. Please upload PDF or TXT files only.' };
      }
      
      const result = await uploadResume(file);
      
      // Clear cached match scores when resume changes
      await clearMatchScores();
      
      return result;
    } catch (error) {
      return { error: error.message };
    }
  });
  
  // Get current resume info
  fastify.get('/api/resume', async () => {
    const resume = await getCurrentResume();
    
    if (!resume) {
      return { hasResume: false };
    }
    
    return {
      hasResume: true,
      filename: resume.filename,
      uploadedAt: resume.uploadedAt,
      characterCount: resume.characterCount,
      // Don't send full text to client for security
      preview: resume.text.substring(0, 200) + '...'
    };
  });
  
  // Delete/clear resume
  fastify.delete('/api/resume', async () => {
    const { saveResume } = await import('../storage/redisStore.js');
    await saveResume(null);
    await clearMatchScores();
    
    return { success: true, message: 'Resume deleted' };
  });
}
