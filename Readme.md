# AI Job Portal

An AI-powered job portal with smart matching, intelligent filtering, and application tracking. Built with React 19, Node.js/Fastify, Google Gemini AI, JSearch API, and Redis.

![Architecture](https://via.placeholder.com/800x400?text=AI+Job+Portal+Architecture)

## 🎯 Features

- **Real Job Data** - Fetches live jobs from JSearch API (RapidAPI)
- **AI Matching** - Gemini-powered resume-job scoring (0-100%)
- **Smart Filters** - Title, skills, date, type, mode, location, match score
- **Application Tracking** - Track status: Applied → Interview → Offer/Rejected
- **AI Assistant** - Natural language job search and help
- **Resume Upload** - PDF/TXT parsing with text extraction

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐                │
│  │  Job Feed   │ │   Filters   │ │  AI Chat    │                │
│  │  + Cards    │ │   Panel     │ │  Sidebar    │                │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘                │
│         │               │               │                        │
│  ┌──────┴───────────────┴───────────────┴──────┐                │
│  │              React + Vite                    │                │
│  └──────────────────────┬───────────────────────┘                │
└─────────────────────────┼────────────────────────────────────────┘
                          │ HTTP/REST
┌─────────────────────────┼────────────────────────────────────────┐
│                         ▼                                        │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    Fastify Server                         │   │
│  │  ┌────────────┐ ┌────────────┐ ┌────────────┐            │   │
│  │  │ /api/jobs  │ │/api/resume │ │ /api/chat  │            │   │
│  │  └─────┬──────┘ └─────┬──────┘ └─────┬──────┘            │   │
│  └────────┼──────────────┼──────────────┼────────────────────┘   │
│           │              │              │                        │
│  ┌────────┴──────────────┴──────────────┴────────────────────┐   │
│  │                     SERVICES                               │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │   │
│  │  │   Job    │ │  Match   │ │  Resume  │ │   Chat   │      │   │
│  │  │ Service  │ │ Service  │ │ Service  │ │ Service  │      │   │
│  │  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘      │   │
│  └───────┼────────────┼────────────┼────────────┼────────────┘   │
│          │            │            │            │                │
│          ▼            │            ▼            │                │
│   ┌──────────┐        │     ┌──────────┐        │                │
│   │Mock Jobs │        │     │  Redis   │        │                │
│   │  (52)    │        │     │(Upstash) │        │                │
│   └──────────┘        │     └──────────┘        │                │
│                       │                         │                │
│                       ▼                         ▼                │
│               ┌──────────────────────────────────┐               │
│               │       Google Gemini API          │               │
│               │      (gemini-1.5-flash)          │               │
│               └──────────────────────────────────┘               │
│                          BACKEND                                 │
└──────────────────────────────────────────────────────────────────┘
```

### Data Flow

```
User uploads resume → Parse PDF/TXT → Extract text → Store in Redis
                                                           ↓
User views jobs ← Attach scores ← Score all jobs ← Gemini AI analyzes
                                                           ↑
                                           Resume text + Job requirements
```

## 🚀 Setup Instructions

### Prerequisites

- Node.js 18+
- npm or yarn
- Google Gemini API key (optional - falls back to mock scoring)
- Upstash Redis account (optional - falls back to in-memory)

### Environment Variables

Create `.env` in the `server/` directory:

```env
PORT=3001
GEMINI_API_KEY=your_gemini_api_key_here
RAPIDAPI_KEY=your_rapidapi_key_here
UPSTASH_REDIS_REST_URL=your_upstash_url_here
UPSTASH_REDIS_REST_TOKEN=your_upstash_token_here
NODE_ENV=development
```

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd ai-job-portal

# Install backend dependencies
cd server
npm install

# Install frontend dependencies  
cd ../client
npm install
```

### Running Locally

```bash
# Terminal 1: Start backend (port 3001)
cd server
npm run dev

# Terminal 2: Start frontend (port 3000)
cd client
npm run dev
```

Open http://localhost:3000 in your browser.

## 🤖 AI Matching Logic

### How Scoring Works

1. **Resume Text Extraction**: Parse uploaded PDF/TXT to extract plain text
2. **Job Analysis**: For each job, create a prompt with:
   - Resume text (first 3000 chars)
   - Job title, company, description
   - Required skills
3. **Gemini API Call**: Send prompt asking for 0-100 score + reasons
4. **Score Caching**: Store in Redis with 1-hour TTL

### Matching Algorithm (Simplified)

```javascript
const prompt = `
Compare this resume to the job posting.
Resume: ${resumeText}
Job: ${job.title} - ${job.skills.join(', ')}

Return JSON: {"score": 0-100, "reasons": ["...", "..."]}

Score guidelines:
- 80-100: Excellent match (skills align closely)
- 60-79: Good match (most requirements met)
- 40-59: Moderate match (some relevant skills)
- 20-39: Low match (few matching qualifications)
- 0-19: Poor match (minimal alignment)
`;
```

### Efficiency Considerations

- **Batch Processing**: Process 5 jobs in parallel to avoid rate limits
- **Caching**: Match scores cached in Redis for 1 hour
- **Fallback**: Mock scoring when API unavailable (keyword matching)
- **Truncation**: Resume text limited to 3000 chars for speed

## 🔔 Smart Popup Flow (Critical Thinking)

### Design Decision

The "Did you apply?" popup appears when users return to the app after clicking Apply.

### Flow

```
1. User clicks Apply → Store job in pendingApplyJob state
2. Open job URL in new tab → window.open(job.applyUrl, '_blank')
3. User applies on external site
4. User returns to app → visibilitychange event fires
5. Show popup with 3 options
6. User selects option → Save to Redis if "Yes, Applied"
```

### Edge Cases Handled

| Edge Case | Solution |
|-----------|----------|
| User closes popup without selecting | `onClose` clears pending state |
| Multiple tabs open | Only one pending job tracked at a time |
| User applied earlier | "Applied Earlier" option saves with same status |
| Network error on save | Error caught, popup closes gracefully |
| Fast tab switching | 500ms delay before showing popup |

### Alternatives Considered

1. **Browser extension**: More accurate but requires installation
2. **URL tracking**: Privacy concerns, doesn't work cross-domain
3. **Manual "Mark Applied"**: Less engagement, easy to forget
4. **Push notification**: Requires permissions, too intrusive

**Chosen approach**: Visibility change detection is unobtrusive and works reliably.

## 📈 Scalability

### Current Approach (Prototype)

- In-memory fallback for development
- Redis for production persistence
- 52 mock jobs loaded in memory

### Scaling to 100 Jobs

✅ Already supported. Mock data has 52 jobs, easily extended.

### Scaling to 10,000 Users

| Component | Current | Scaled Solution |
|-----------|---------|-----------------|
| Storage | Single Redis instance | Redis Cluster |
| Job Data | In-memory | PostgreSQL + Redis cache |
| AI Matching | Per-request | Job queue (Bull) + batch processing |
| Auth | None (single user) | JWT + user-scoped data |
| API | Single Fastify | Load balancer + multiple instances |

### Recommendations for Scale

```
┌─────────┐     ┌─────────────┐     ┌──────────────┐
│  CDN    │────▶│ Load        │────▶│ Fastify      │
│(Static) │     │ Balancer    │     │ Instances    │
└─────────┘     └─────────────┘     └──────┬───────┘
                                           │
                      ┌────────────────────┼────────────────────┐
                      ▼                    ▼                    ▼
               ┌──────────┐         ┌──────────┐         ┌──────────┐
               │PostgreSQL│         │  Redis   │         │ Job Queue│
               │ (Jobs)   │         │ (Cache)  │         │  (Bull)  │
               └──────────┘         └──────────┘         └──────────┘
```

## ⚖️ Tradeoffs

### Current Limitations

| Limitation | Reason | Mitigation |
|------------|--------|------------|
| Single user | Prototype simplicity | Add auth for production |
| Mock jobs | No API key needed | Support Adzuna/JSearch APIs |
| No persistence (fallback) | Development ease | Always use Redis in prod |
| AI costs | Per-job API calls | Batch + cache aggressively |

### Improvements with More Time

1. **User Authentication** - JWT + social login
2. **Real Job API** - Integrate Adzuna or JSearch
3. **Email Notifications** - Application status updates
4. **Advanced Analytics** - Success rate, time-to-hire
5. **Mobile App** - React Native version
6. **Interview Prep** - AI-powered interview questions
7. **Salary Insights** - Market rate comparisons

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite, Vanilla CSS |
| Backend | Node.js, Fastify |
| AI | Google Gemini (gemini-1.5-flash) |
| Jobs API | JSearch (RapidAPI) |
| Storage | Redis (Upstash) |
| PDF Parsing | pdf-parse |

## 📁 Project Structure

```
ai-job-portal/
├── server/
│   ├── index.js              # Fastify entry point
│   ├── routes/
│   │   ├── jobs.js           # Job endpoints
│   │   ├── resume.js         # Resume upload
│   │   ├── applications.js   # Tracking
│   │   └── chat.js           # AI chat
│   ├── services/
│   │   ├── jobService.js     # Job filtering
│   │   ├── matchService.js   # Gemini matching
│   │   ├── resumeService.js  # PDF parsing
│   │   └── chatService.js    # AI responses
│   ├── data/
│   │   └── mockJobs.js       # 52 sample jobs
│   └── storage/
│       └── redisStore.js     # Redis/fallback
├── client/
│   ├── src/
│   │   ├── App.jsx           # Main component
│   │   ├── components/       # UI components
│   │   ├── services/         # API client
│   │   └── index.css         # Design system
│   └── index.html
└── README.md
```

## 📝 License

MIT

---

Built with ❤️ for the AI Job Portal challenge
# ai-job-tracker
# AI-powered-job-tracker-with-smart-matching
