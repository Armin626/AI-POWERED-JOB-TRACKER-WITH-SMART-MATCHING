// AI Chat service - Works with job context and resume
import { model } from './matchService.js';
import { getJobs, getJobsFromAPI } from './jobService.js';
import { getResume, getMatchScores } from '../storage/redisStore.js';

// Get current jobs from cache or fetch
async function getCurrentJobs() {
  try {
    return await getJobsFromAPI('software developer');
  } catch (e) {
    return getJobs();
  }
}

export async function processChat(message) {
  console.log(`💬 Chat: "${message}"`);
  
  // Get context
  const resume = await getResume();
  const jobs = await getCurrentJobs();
  const matchScores = await getMatchScores() || {};
  
  // Create job list with scores
  const jobsWithScores = jobs.map(j => ({
    ...j,
    matchScore: matchScores[j.id]?.score || null
  }));
  
  // Parse user intent
  const lowerMsg = message.toLowerCase();
  
  // Check if asking about specific topics
  const isAskingAboutJobs = /job|position|role|vacanc|opening|work|career/i.test(message);
  const isAskingAboutResume = /resume|cv|upload|match|score|skill/i.test(message);
  const isAskingForHelp = /help|how|what|where|explain|guide/i.test(message);
  const isAskingForList = /show|list|find|search|give|get|available/i.test(message);
  
  // Filter jobs based on message
  let filteredJobs = [...jobsWithScores];
  let appliedFilters = [];
  
  // Work mode filters
  if (lowerMsg.includes('remote')) {
    filteredJobs = filteredJobs.filter(j => j.workMode === 'remote');
    appliedFilters.push('remote');
  }
  if (lowerMsg.includes('hybrid')) {
    filteredJobs = filteredJobs.filter(j => j.workMode === 'hybrid');
    appliedFilters.push('hybrid');
  }
  if (lowerMsg.includes('onsite') || lowerMsg.includes('on-site') || lowerMsg.includes('office')) {
    filteredJobs = filteredJobs.filter(j => j.workMode === 'on-site');
    appliedFilters.push('on-site');
  }
  
  // Job type filters
  if (lowerMsg.includes('full-time') || lowerMsg.includes('fulltime') || lowerMsg.includes('full time')) {
    filteredJobs = filteredJobs.filter(j => j.jobType === 'full-time');
    appliedFilters.push('full-time');
  }
  if (lowerMsg.includes('part-time') || lowerMsg.includes('parttime') || lowerMsg.includes('part time')) {
    filteredJobs = filteredJobs.filter(j => j.jobType === 'part-time');
    appliedFilters.push('part-time');
  }
  if (lowerMsg.includes('contract')) {
    filteredJobs = filteredJobs.filter(j => j.jobType === 'contract');
    appliedFilters.push('contract');
  }
  if (lowerMsg.includes('intern')) {
    filteredJobs = filteredJobs.filter(j => j.jobType === 'internship');
    appliedFilters.push('internship');
  }
  
  // Skill filters
  const skillKeywords = [
    'react', 'angular', 'vue', 'svelte', 'javascript', 'typescript', 'node', 'nodejs',
    'python', 'django', 'flask', 'java', 'spring', 'go', 'golang', 'rust', 'ruby', 'rails',
    'php', 'laravel', 'swift', 'kotlin', 'c++', 'c#', '.net', 'dotnet',
    'aws', 'azure', 'gcp', 'cloud', 'docker', 'kubernetes', 'k8s', 'devops',
    'sql', 'postgres', 'mysql', 'mongodb', 'redis', 'graphql',
    'machine learning', 'ml', 'ai', 'data science', 'tensorflow', 'pytorch',
    'figma', 'ui', 'ux', 'design', 'frontend', 'backend', 'fullstack', 'full stack'
  ];
  
  const mentionedSkills = skillKeywords.filter(skill => lowerMsg.includes(skill));
  
  if (mentionedSkills.length > 0) {
    filteredJobs = filteredJobs.filter(j => 
      j.skills?.some(jobSkill => 
        mentionedSkills.some(s => jobSkill.toLowerCase().includes(s))
      ) || 
      j.title?.toLowerCase().split(/\s+/).some(word => mentionedSkills.includes(word)) ||
      j.description?.toLowerCase().includes(mentionedSkills[0])
    );
    appliedFilters.push(...mentionedSkills);
  }
  
  // Best matches / high score
  if (lowerMsg.includes('best') || lowerMsg.includes('highest') || lowerMsg.includes('top match')) {
    filteredJobs = filteredJobs.filter(j => j.matchScore && j.matchScore > 50);
    filteredJobs.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    appliedFilters.push('best matches');
  }
  
  // Try Gemini if available for complex queries
  if (model && !isAskingForList && (isAskingForHelp || message.length > 50)) {
    try {
      const response = await getGeminiResponse(message, jobs.slice(0, 15), resume);
      if (response) return response;
    } catch (e) {
      console.log('Gemini not available, using fallback');
    }
  }
  
  // Generate response based on intent
  
  // Resume/matching questions
  if (isAskingAboutResume && !isAskingForList) {
    if (!resume) {
      return {
        type: 'text',
        message: `📄 **Resume Upload**\n\nYou haven't uploaded a resume yet! To get personalized job matches:\n\n1. Click **"Upload Resume"** in the header\n2. Select a PDF or TXT file\n3. Click **"Calculate Matches"** to get AI scores\n\nOnce uploaded, I can tell you which jobs match your skills! 🎯`
      };
    } else {
      const resumeSkills = extractResumeSkills(resume.text);
      const matchingJobs = jobsWithScores.filter(j => j.matchScore && j.matchScore > 50);
      
      return {
        type: 'text',
        message: `📄 **Your Resume**\n\n✅ Uploaded: ${resume.filename}\n📅 Date: ${new Date(resume.uploadedAt).toLocaleDateString()}\n\n**Detected Skills:** ${resumeSkills.slice(0, 8).join(', ') || 'Click "Calculate Matches" to analyze'}\n\n${matchingJobs.length > 0 
          ? `**Top Matches:** ${matchingJobs.slice(0, 3).map(j => `${j.title} (${j.matchScore}%)`).join(', ')}`
          : 'Click **"Calculate Matches"** to find jobs that fit your profile!'}`
      };
    }
  }
  
  // Job listing request
  if (isAskingForList || (isAskingAboutJobs && appliedFilters.length > 0)) {
    if (filteredJobs.length === 0) {
      return {
        type: 'text',
        message: `🔍 No jobs found for "${appliedFilters.join(', ')}".\n\nTry:\n• "Show me remote jobs"\n• "Find React developer positions"\n• "What Python jobs are available?"`
      };
    }
    
    // Sort by match score if available
    filteredJobs.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    
    const jobList = filteredJobs.slice(0, 5).map(j => {
      const scoreText = j.matchScore ? ` - **${j.matchScore}% match**` : '';
      return `• **${j.title}** at ${j.company}${scoreText}\n  📍 ${j.location} | ${j.workMode} | ${j.jobType}`;
    }).join('\n\n');
    
    const filterText = appliedFilters.length > 0 ? ` (${appliedFilters.join(', ')})` : '';
    
    return {
      type: 'text',
      message: `🎯 **Found ${filteredJobs.length} jobs${filterText}:**\n\n${jobList}${filteredJobs.length > 5 ? `\n\n...and ${filteredJobs.length - 5} more. Use the filters on the left to explore!` : ''}`
    };
  }
  
  // Help/how-to questions
  if (isAskingForHelp) {
    if (lowerMsg.includes('upload') || lowerMsg.includes('resume')) {
      return {
        type: 'text',
        message: `📤 **How to Upload Resume:**\n\n1. Click **"Upload Resume"** button (top right)\n2. Drag & drop or click to select file\n3. Supports **PDF** or **TXT** format\n4. After upload, click **"Calculate Matches"**\n\nYour resume is used to find the best matching jobs! ✨`
      };
    }
    if (lowerMsg.includes('filter')) {
      return {
        type: 'text',
        message: `🔍 **How to Filter Jobs:**\n\nUse the left panel to filter by:\n• **Role/Title** - Search by job name\n• **Skills** - Click to select multiple\n• **Date Posted** - Recent jobs\n• **Job Type** - Full-time, Part-time, etc.\n• **Work Mode** - Remote, Hybrid, On-site\n• **Location** - City or region\n• **Match Score** - High/Medium matches`
      };
    }
    if (lowerMsg.includes('apply') || lowerMsg.includes('application')) {
      return {
        type: 'text',
        message: `📝 **How to Apply:**\n\n1. Find a job you like\n2. Click **"Apply Now"** on the card\n3. Complete the application on the company site\n4. When you return, confirm if you applied\n5. Track all applications in **"My Applications"**`
      };
    }
    if (lowerMsg.includes('match') || lowerMsg.includes('score')) {
      return {
        type: 'text', 
        message: `✨ **AI Matching:**\n\n1. Upload your resume first\n2. Click **"Calculate Matches"**\n3. Each job gets a score (0-100%):\n   🟢 **>70%** = Great match\n   🟡 **40-70%** = Moderate\n   ⚪ **<40%** = Low match\n\nTop matches appear in the "Best Matches" section!`
      };
    }
  }
  
  // Default response with job count
  return {
    type: 'text',
    message: `👋 I can help you with:\n\n🔍 **Find Jobs:** "Show me remote React jobs"\n📄 **Resume:** "How do I upload my resume?"\n⭐ **Matches:** "What are my best matches?"\n📊 **Features:** "How do filters work?"\n\n📊 Currently **${jobs.length} jobs** available!${resume ? `\n✅ Resume uploaded` : '\n📝 Upload resume to get match scores'}`
  };
}

// Extract skills from resume text
function extractResumeSkills(text) {
  if (!text) return [];
  
  const skills = [
    'JavaScript', 'TypeScript', 'React', 'Angular', 'Vue', 'Node.js', 'Python',
    'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin',
    'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Git', 'Linux',
    'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'GraphQL', 'REST',
    'Machine Learning', 'TensorFlow', 'PyTorch', 'SQL', 'HTML', 'CSS',
    'Figma', 'Sketch', 'Adobe XD', 'Agile', 'Scrum', 'JIRA'
  ];
  
  const textLower = text.toLowerCase();
  return skills.filter(skill => textLower.includes(skill.toLowerCase()));
}

// Get Gemini response for complex queries
async function getGeminiResponse(message, jobs, resume) {
  if (!model) return null;
  
  const jobSummary = jobs.map(j => 
    `- ${j.title} at ${j.company} (${j.location}, ${j.workMode})`
  ).join('\n');
  
  const prompt = `You are a helpful job portal assistant. Answer the user's question concisely.

Available jobs (${jobs.length} total):
${jobSummary}

User resume: ${resume ? 'Uploaded' : 'Not uploaded'}
${resume ? `Skills detected: ${extractResumeSkills(resume.text).join(', ')}` : ''}

User question: ${message}

Give a helpful, concise response (max 100 words):`;

  try {
    const result = await model.generateContent(prompt);
    return {
      type: 'text',
      message: result.response.text().trim()
    };
  } catch (e) {
    return null;
  }
}
