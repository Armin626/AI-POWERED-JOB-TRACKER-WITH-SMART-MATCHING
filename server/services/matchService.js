// AI Match service - Uses Gemini or smart keyword matching for resume-job scoring
import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI = null;
let model = null;

export function initGemini() {
  if (!process.env.GEMINI_API_KEY) {
    console.log('⚠️  Gemini API key not configured - using smart keyword matching');
    return false;
  }
  
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    console.log('✅ Gemini AI initialized for job matching');
    return true;
  } catch (error) {
    console.error('Failed to initialize Gemini:', error.message);
    return false;
  }
}

// Common skills for matching
const SKILL_KEYWORDS = [
  // Languages
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'golang', 
  'rust', 'ruby', 'php', 'swift', 'kotlin', 'scala', 'r ', 'matlab',
  // Frontend
  'react', 'angular', 'vue', 'svelte', 'next.js', 'nextjs', 'gatsby', 'html', 'css', 
  'sass', 'scss', 'tailwind', 'bootstrap', 'jquery', 'redux', 'webpack',
  // Backend
  'node', 'nodejs', 'express', 'fastify', 'django', 'flask', 'fastapi', 
  'spring', 'rails', 'laravel', '.net', 'asp.net',
  // Database
  'sql', 'mysql', 'postgresql', 'postgres', 'mongodb', 'redis', 'elasticsearch',
  'dynamodb', 'cassandra', 'oracle', 'firebase', 'supabase',
  // Cloud/DevOps
  'aws', 'amazon web services', 'azure', 'gcp', 'google cloud', 'docker', 
  'kubernetes', 'k8s', 'terraform', 'ansible', 'jenkins', 'ci/cd', 'github actions',
  // AI/ML
  'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'keras', 
  'nlp', 'computer vision', 'data science', 'pandas', 'numpy', 'scikit',
  // Mobile
  'react native', 'flutter', 'ios', 'android', 'swiftui', 'jetpack compose',
  // Other
  'graphql', 'rest', 'api', 'microservices', 'agile', 'scrum', 'jira',
  'git', 'github', 'gitlab', 'linux', 'unix', 'bash', 'figma', 'sketch'
];

// Extract skills from text
function extractSkills(text) {
  if (!text) return [];
  const textLower = text.toLowerCase();
  
  return SKILL_KEYWORDS.filter(skill => {
    // Handle special cases
    if (skill === 'r ') return /\br\b/i.test(text);
    if (skill === 'go') return /\bgo\b|\bgolang\b/i.test(text);
    if (skill === 'c++') return text.includes('c++') || text.includes('cpp');
    if (skill === 'c#') return text.includes('c#') || text.includes('csharp');
    return textLower.includes(skill);
  }).map(s => s.trim());
}

// Calculate match score using smart keyword matching
function calculateKeywordMatch(resumeText, job) {
  const resumeSkills = extractSkills(resumeText);
  const jobSkills = [...(job.skills || []), ...extractSkills(job.description || ''), ...extractSkills(job.title || '')];
  const uniqueJobSkills = [...new Set(jobSkills.map(s => s.toLowerCase()))];
  
  // Find matching skills
  const matchingSkills = resumeSkills.filter(skill => 
    uniqueJobSkills.some(jobSkill => 
      jobSkill.includes(skill) || skill.includes(jobSkill)
    )
  );
  
  const reasons = [];
  let score = 20; // Base score
  
  // Skill match scoring
  if (matchingSkills.length > 0) {
    const skillBonus = Math.min(50, matchingSkills.length * 10);
    score += skillBonus;
    reasons.push(`Skills match: ${[...new Set(matchingSkills)].slice(0, 4).join(', ')}`);
  }
  
  // Title keyword match
  const titleWords = job.title?.toLowerCase().split(/[\s,.-]+/).filter(w => w.length > 2) || [];
  const resumeLower = resumeText.toLowerCase();
  const titleMatches = titleWords.filter(word => 
    resumeLower.includes(word) && word.length > 3
  );
  
  if (titleMatches.length > 0) {
    score += Math.min(20, titleMatches.length * 5);
    reasons.push(`Role experience: ${titleMatches.slice(0, 3).join(', ')}`);
  }
  
  // Experience level indicators
  const seniorTerms = ['senior', 'lead', 'principal', 'staff', 'architect', 'manager'];
  const juniorTerms = ['junior', 'entry', 'associate', 'intern', 'graduate'];
  
  const jobLevel = seniorTerms.some(t => job.title?.toLowerCase().includes(t)) ? 'senior' :
                   juniorTerms.some(t => job.title?.toLowerCase().includes(t)) ? 'junior' : 'mid';
  
  const resumeHasSeniorExp = seniorTerms.some(t => resumeLower.includes(t)) || 
                              /\d+\+?\s*years?\s*(of\s*)?(experience|exp)/i.test(resumeText);
  
  if ((jobLevel === 'senior' && resumeHasSeniorExp) || 
      (jobLevel === 'junior' && !resumeHasSeniorExp) ||
      jobLevel === 'mid') {
    score += 10;
    reasons.push('Experience level fits');
  }
  
  // Cap and floor
  score = Math.max(15, Math.min(100, score));
  
  if (reasons.length === 0) {
    reasons.push('Review job requirements manually');
  }
  
  return { score: Math.round(score), reasons };
}

// Calculate match score - tries Gemini first, falls back to keyword matching
export async function calculateMatchScore(resumeText, job) {
  // Always use keyword matching for now (fast and reliable)
  // Can enable Gemini for higher accuracy if API key is available
  
  if (model && process.env.USE_GEMINI_MATCHING === 'true') {
    try {
      return await calculateGeminiMatch(resumeText, job);
    } catch (e) {
      console.log(`Gemini failed for ${job.title}, using keyword match`);
    }
  }
  
  // Use smart keyword matching
  return calculateKeywordMatch(resumeText, job);
}

// Gemini-based matching (optional)
async function calculateGeminiMatch(resumeText, job) {
  const prompt = `Compare resume to job and return JSON only: {"score": 0-100, "reasons": ["reason1", "reason2"]}

Resume (excerpt): ${resumeText.substring(0, 2000)}

Job: ${job.title} at ${job.company}
Skills needed: ${job.skills?.join(', ') || 'Not specified'}
Description: ${job.description?.substring(0, 500) || 'N/A'}

Return only valid JSON:`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const match = text.match(/\{[\s\S]*\}/);
  if (match) {
    const parsed = JSON.parse(match[0]);
    return {
      score: Math.max(0, Math.min(100, parsed.score)),
      reasons: parsed.reasons?.slice(0, 3) || []
    };
  }
  throw new Error('Failed to parse Gemini response');
}

// Batch calculate match scores
export async function calculateBatchMatchScores(resumeText, jobs) {
  console.log(`\n🎯 Calculating match scores for ${jobs.length} jobs...`);
  
  const scores = {};
  let processed = 0;
  
  for (const job of jobs) {
    try {
      const result = await calculateMatchScore(resumeText, job);
      scores[job.id] = result;
      processed++;
      
      // Log progress every 10 jobs
      if (processed % 10 === 0) {
        console.log(`   Processed ${processed}/${jobs.length} jobs`);
      }
    } catch (e) {
      scores[job.id] = { score: 30, reasons: ['Unable to analyze'] };
    }
  }
  
  console.log(`✅ Matching complete! ${processed} jobs scored`);
  
  return scores;
}

export { model };
