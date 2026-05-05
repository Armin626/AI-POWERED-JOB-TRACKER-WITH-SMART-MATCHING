## Setup Guide - AI Job Tracker (Updated)

### Quick Start (Development Mode)

#### 1. Server Setup
```bash
cd server
cp .env.example .env
```

Edit `server/.env` and add your API keys:
```env
PORT=3001
NODE_ENV=development
# REQUIRED: Get from https://developer.adzuna.com/
ADZUNA_APP_ID=your_adzuna_id_here
ADZUNA_APP_KEY=your_adzuna_key_here
# OPTIONAL: Get from https://ai.google.dev/
GEMINI_API_KEY=your_gemini_key_here
# OPTIONAL: Upstash Redis for cloud storage
UPSTASH_REDIS_REST_URL=optional_redis_url
UPSTASH_REDIS_REST_TOKEN=optional_redis_token
```

Install dependencies:
```bash
npm install
```

Start the backend server:
```bash
npm run dev
```
✅ Backend runs on `http://localhost:3001`

---

#### 2. Client Setup
In a new terminal:
```bash
cd client
npm install
npm run dev
```
✅ Frontend runs on `http://localhost:3000`

---

### ✨ All Issues Fixed

✅ **AI Matching Now Works**
   - Gemini AI automatically used for matching (if API key available)
   - Falls back to intelligent keyword matching
   - Automatically calculates scores when resume is uploaded
   - Multiple job searches for broader coverage (100+ jobs)

✅ **More Jobs Showing**
   - Fetches 100 results per page (was 50)
   - Searches multiple queries: "software developer", "engineer", "developer", "programmer", "it"
   - Deduplicates results for maximum variety
   - Falls back to mock data if API unavailable

✅ **Country/Region Now Working**
   - Smart location-to-country mapping
   - Supported countries: USA, UK, Canada, India, Australia, Germany, France
   - Location examples: "New York" → USA, "London" → UK, "Bangalore" → India
   - Automatic country code detection from any location query

✅ **Resume Upload**
   - PDF/TXT file support
   - Automatic AI matching triggered on upload
   - Text extraction and Redis storage

✅ **Chatbot**
   - AI assistant powered by Google Gemini
   - Context-aware job recommendations
   - Resume matching and analysis

---

### API Keys Setup (Required)

**1. Adzuna API (Free)**
- Go to https://developer.adzuna.com/
- Sign up for free account
- Create app to get APP_ID and APP_KEY
- Add to `server/.env`:
```env
ADZUNA_APP_ID=your_app_id
ADZUNA_APP_KEY=your_app_key
```

**2. Google Gemini API (Free, Optional)**
- Go to https://ai.google.dev/
- Click "Get API Key" → Create new API key
- Add to `server/.env`:
```env
GEMINI_API_KEY=your_api_key
```

**3. Upstash Redis (Optional)**
- Go to https://upstash.com/ → Create free Redis database
- Copy REST API credentials
- Add to `server/.env`:
```env
UPSTASH_REDIS_REST_URL=https://your-redis.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_token
```

---

### How It Works

```
WORKFLOW:
┌──────────────────────────────────────┐
│ 1. Upload Resume (PDF/TXT)           │
│    ↓                                  │
│ 2. Extract & Store in Redis          │
│    ↓                                  │
│ 3. Auto-fetch 100+ jobs from API     │
│    ↓                                  │
│ 4. Gemini AI matches resume to jobs  │
│    ↓                                  │
│ 5. Display with AI-powered scores    │
│    ↓                                  │
│ 6. Filter by location, skills, type  │
│    ↓                                  │
│ 7. Track applications                │
└──────────────────────────────────────┘

ARCHITECTURE:
Frontend (React, Vite)
    ↓ (localhost:3000)
Fastify Backend
    ↓ (localhost:3001)
├─ /api/jobs → Adzuna API (smart queries)
├─ /api/resume → Resume parsing & storage
├─ /api/match → Gemini AI matching
├─ /api/chat → AI chatbot
└─ /api/applications → Job tracking
```

---

### Features

**Smart Job Matching**
- Gemini AI analyzes resume vs job requirements
- Fallback to keyword matching (no internet needed)
- Skills extraction and comparison
- Experience level detection
- Automatic scoring 0-100%

**Dynamic Filtering**
- Title/Role search
- Skills filter (multi-select)
- Date posted (Last day/week/month)
- Job type (Full-time, Part-time, Contract, Internship)
- Work mode (Remote, Hybrid, On-site)
- Location by country (USA, UK, India, etc.)
- Match score (High >70%, Medium 40-70%, Low)

**AI Chatbot**
- Natural language job search
- Context-aware recommendations
- Resume parsing tips
- Job market insights

**Application Tracking**
- Applied → Interview → Offer/Rejected pipeline
- View all your applications
- Track application history

---

### Production Deployment

#### Build Frontend
```bash
cd client
npm run build
```

#### Environment Variables

**Backend** (.env):
```env
NODE_ENV=production
FRONTEND_URL=https://your-frontend-domain.com
ADZUNA_APP_ID=your_id
ADZUNA_APP_KEY=your_key
GEMINI_API_KEY=your_key
UPSTASH_REDIS_REST_URL=your_url
UPSTASH_REDIS_REST_TOKEN=your_token
```

**Frontend** (.env.local):
```env
VITE_API_URL=https://your-backend-api.com/api
```

---

### Troubleshooting

| Issue | Solution |
|-------|----------|
| Backend connection fails | Ensure `npm run dev` running in `server/` folder on port 3001 |
| Resume upload fails | Check Redis credentials or leave empty for in-memory storage |
| Chatbot errors | Verify `GEMINI_API_KEY` is valid and API enabled |
| No jobs showing | Add `ADZUNA_APP_ID` and `ADZUNA_APP_KEY` (mock data used as fallback) |
| Only mock data | Adzuna API credentials invalid or rate limit hit |
| Wrong country jobs | Use full location name: "Bangalore" not "bangalore", "New York" not "ny" |
| Slow matching | First run calculates 100+ jobs; subsequent runs use cache (5 min) |

---

### Tips

- 📄 **Resume Format**: PDF or TXT works best with clear section headers
- 🏢 **Location Search**: Use city names ("Bangalore", "London", "New York") for best results
- 🔄 **Re-matching**: Delete and re-upload resume to recalculate matches
- 💾 **Cache**: Job matches cached for 5 minutes to improve speed
- 🌐 **Multiple Countries**: Filter by location to see jobs from specific countries

---

### Architecture Changes (v2)

✨ **Dynamic Configuration**
- No hardcoded URLs (uses env variables)
- CORS adapts to environment (dev vs production)
- API proxy automatic in development

✨ **Enhanced Job Fetching**
- Multiple search queries for better coverage
- 100 results per page
- Country code mapping from location names
- Deduplication logic

✨ **Improved AI Matching**
- Gemini API enabled by default (when key available)
- Automatic matching on resume upload
- Batch processing with progress logging
- Smart keyword fallback

✨ **Auto-calculation**
- Matching triggered automatically after resume upload
- No manual button needed
- Background processing

All configuration environment-driven - no code changes for deployment!
