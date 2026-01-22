// Chat routes
import { processChat } from '../services/chatService.js';

export default async function chatRoutes(fastify) {
  // Process chat message
  fastify.post('/api/chat', async (request) => {
    const { message } = request.body;
    
    if (!message || message.trim().length === 0) {
      return { error: 'Message is required' };
    }
    
    try {
      const response = await processChat(message.trim());
      return response;
    } catch (error) {
      console.error('Chat error:', error);
      return { 
        type: 'text',
        message: 'Sorry, I encountered an error. Please try again.'
      };
    }
  });
}
