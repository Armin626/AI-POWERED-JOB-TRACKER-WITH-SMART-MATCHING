## Setup Guide - AI Job Tracker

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
GEMINI_API_KEY=your_gemini_key_here
ADZUNA_APP_ID=your_adzuna_id_here
ADZUNA_APP_KEY=your_adzuna_key_here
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

### ✨ What's Fixed

✅ **No More Hardcoded URLs** - API dynamically uses:
   - `http://localhost:3001/api` in development
   - Production URL in production builds

✅ **CORS Configured Dynamically** - Server accepts:
   - Development: `localhost:3000` and `localhost:3001`
   - Production: URL from `FRONTEND_URL` env variable

✅ **Resume Upload** - Now works with:
   - PDF/TXT file upload
   - Text extraction
   - Redis storage

✅ **Job Loading** - Fetches and displays jobs with:
   - Smart filtering
   - Mock data fallback
   - Adzuna API integration (when credentials provided)

✅ **Chatbot** - AI assistant powered by:
   - Google Gemini API
   - Context-aware job recommendations
   - Resume matching

---

### Production Deployment

#### Build Frontend
```bash
cd client
npm run build
```
Creates optimized build in `client/dist/`

#### Production Environment Variables

**Backend** (.env):
```env
NODE_ENV=production
FRONTEND_URL=https://your-frontend-domain.com
# ... other API keys
```

**Frontend** (.env.local):
```env
VITE_API_URL=https://your-backend-api.com/api
```

---

### Troubleshooting

**Issue**: "Cannot connect to backend"
- Solution: Ensure `npm run dev` is running in the `server` folder and backend is on port 3001

**Issue**: "Resume upload fails"
- Solution: Check that `UPSTASH_REDIS_REST_URL` and token are set (or leave empty for in-memory storage)

**Issue**: "Chatbot returns errors"
- Solution: Verify `GEMINI_API_KEY` is valid in `server/.env`

**Issue**: "No jobs showing"
- Solution: Add `ADZUNA_APP_ID` and `ADZUNA_APP_KEY` or mock data will be used

---

### Architecture Changes

The app now intelligently routes:
```
DEVELOPMENT:
Client → localhost:3000 (Vite)
       → localhost:3001/api (Backend)

PRODUCTION:
Client → Your frontend domain
       → Your backend API domain
```

All configuration is environment-driven, no code changes needed for deployment!
