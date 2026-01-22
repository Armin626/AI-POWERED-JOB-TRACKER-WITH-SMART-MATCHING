// Resume parsing service
import pdfParse from 'pdf-parse';
import { saveResume, getResume } from '../storage/redisStore.js';

// Parse PDF file and extract text
async function parsePDF(buffer) {
  try {
    const data = await pdfParse(buffer);
    return data.text;
  } catch (error) {
    console.error('PDF parsing error:', error.message);
    throw new Error('Failed to parse PDF file');
  }
}

// Parse TXT file
function parseTXT(buffer) {
  return buffer.toString('utf-8');
}

// Upload and process resume
export async function uploadResume(file) {
  const { filename, mimetype } = file;
  const buffer = await file.toBuffer();
  
  let text = '';
  
  if (mimetype === 'application/pdf') {
    text = await parsePDF(buffer);
  } else if (mimetype === 'text/plain') {
    text = parseTXT(buffer);
  } else {
    throw new Error('Unsupported file format. Please upload PDF or TXT.');
  }
  
  // Clean up extracted text
  text = text
    .replace(/\s+/g, ' ')
    .replace(/\n+/g, '\n')
    .trim();
  
  if (text.length < 50) {
    throw new Error('Resume appears to be empty or too short');
  }
  
  const resumeData = {
    filename,
    mimetype,
    text,
    uploadedAt: new Date().toISOString(),
    characterCount: text.length
  };
  
  await saveResume(resumeData);
  
  return {
    success: true,
    filename,
    characterCount: text.length,
    uploadedAt: resumeData.uploadedAt
  };
}

// Get current resume
export async function getCurrentResume() {
  return await getResume();
}

// Delete/replace resume
export async function replaceResume(file) {
  // Simply upload a new one - it will replace the existing
  return await uploadResume(file);
}
