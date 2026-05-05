# Quick Start Guide

## 30 Seconds Setup

### Terminal 1 - Backend
```bash
cd server
npm install
npm run dev
```
✅ Server running on http://localhost:3001

### Terminal 2 - Frontend
```bash
cd client
npm install
npm run dev
```
✅ App running on http://localhost:3000

---

## Get API Keys (5 minutes)

### 1️⃣ Adzuna API (Required for real jobs)
- Visit: https://developer.adzuna.com/
- Sign up → Create app → Copy API_ID and API_KEY
- Add to `server/.env`:
```env
ADZUNA_APP_ID=your_id
ADZUNA_APP_KEY=your_key
```

### 2️⃣ Gemini API (Optional but recommended)
- Visit: https://ai.google.dev/
- Click "Get API Key" → Create
- Add to `server/.env`:
```env
GEMINI_API_KEY=your_key
```

### 3️⃣ Redis (Optional for production)
- Visit: https://upstash.com/ (or use local Redis)
- Create free database
- Add to `server/.env`:
```env
UPSTASH_REDIS_REST_URL=your_url
UPSTASH_REDIS_REST_TOKEN=your_token
```

---

## Using the App

### Step 1: Upload Resume
- Click "📄 Upload Resume"
- Choose PDF or TXT file
- Wait for automatic matching (30 sec)

### Step 2: View Jobs
- See 100+ jobs with AI-powered match scores
- Scores show % match (0-100%)

### Step 3: Filter & Search
**By Location:**
- "New York" or "USA" → USA jobs
- "London" or "UK" → UK jobs
- "Bangalore" or "India" → India jobs
- "Sydney" or "Australia" → Australia jobs

**By Other Criteria:**
- Skills (React, Python, etc.)
- Job type (Full-time, Part-time)
- Work mode (Remote, Hybrid, On-site)
- Date posted (Last day/week/month)
- Match score (High/Medium/Low)

### Step 4: Apply
- Click "Apply" on any job
- Track application status
- Update as: Applied → Interview → Offer

### Step 5: Chat with AI
- Click chatbot icon (💬)
- Ask questions: "Show me remote React jobs"
- Get AI recommendations

---

## Troubleshooting

### Can't connect to backend?
```bash
# Make sure backend is running
cd server
npm run dev
# Should see: Server listening on http://localhost:3001
```

### No jobs showing?
1. Check Adzuna API keys in `server/.env`
2. Mock data will show if API fails
3. Check logs for errors

### Match scores not calculating?
1. Upload a resume first
2. Wait 30 seconds
3. Check browser console for errors
4. Check server logs

### Location filtering not working?
- Use full names: "Bangalore" not "bangalore"
- City names work: "London", "New York"
- Country names work: "USA", "UK", "India"

---

## Project Structure

```
ai-job-tracker/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # UI components
│   │   ├── services/      # API calls
│   │   └── App.jsx        # Main app
│   └── package.json
├── server/                # Node.js backend
│   ├── routes/           # API endpoints
│   ├── services/         # Business logic
│   ├── storage/          # Redis integration
│   └── data/             # Mock jobs
└── README.md
```

---

## Key Features

✨ **Resume Upload**
- PDF/TXT support
- Automatic parsing
- Gemini AI matching

✨ **Smart Job Matching**
- AI-powered scoring (Gemini)
- Keyword matching fallback
- Experience level detection

✨ **Advanced Filtering**
- 7+ countries
- Skills, type, mode, date
- Match score ranges

✨ **AI Chatbot**
- Natural language queries
- Job recommendations
- Resume advice

✨ **Application Tracking**
- Applied → Interview → Offer
- Track all applications
- View history

---

## Environment Files

### server/.env
```env
# Required
PORT=3001
NODE_ENV=development

# Get from https://developer.adzuna.com/
ADZUNA_APP_ID=your_id
ADZUNA_APP_KEY=your_key

# Get from https://ai.google.dev/
GEMINI_API_KEY=your_key

# Optional - Upstash Redis
UPSTASH_REDIS_REST_URL=your_url
UPSTASH_REDIS_REST_TOKEN=your_token

# Production only
FRONTEND_URL=https://your-domain.com
```

### client/.env.local (only for production builds)
```env
VITE_API_URL=https://your-api.com/api
```

---

## Common Commands

```bash
# Development
npm run dev                # Run both client & server
npm run dev:client        # Frontend only
npm run dev:server        # Backend only

# Production
cd client && npm run build # Build frontend
npm start                  # Start backend

# Installation
npm run install:all       # Install all dependencies
```

---

## Tips & Tricks

📌 **First time slow?**
- First matching calculates 100+ jobs
- Cache active after (5 min)
- Subsequent runs faster

📌 **Location not found?**
- Use city or country name
- Examples: "Bangalore", "USA", "London"
- Not city codes: ❌ "BLR", ❌ "NYC"

📌 **Too few jobs?**
- Check Adzuna API credentials
- Mock data (52 jobs) shows if API fails
- Real API gives 100+ jobs

📌 **Match scores low?**
- Resume might not match keywords
- Use clear section headers (Skills, Experience)
- Try different job queries

---

## Support

Stuck? Check:
1. [SETUP_UPDATED.md](SETUP_UPDATED.md) - Detailed setup
2. [FIXES_SUMMARY.md](FIXES_SUMMARY.md) - What was fixed
3. [BEFORE_AFTER.md](BEFORE_AFTER.md) - Comparison
4. Server logs: Look for error messages
5. Browser console: Frontend errors (F12)

---

## Next Steps

1. ✅ Clone repo
2. ✅ Get API keys (5 min)
3. ✅ npm install
4. ✅ npm run dev
5. ✅ Open http://localhost:3000
6. ✅ Upload resume
7. ✅ Browse jobs with AI match scores
8. 🚀 Deploy!

**That's it! You're ready to go!**
