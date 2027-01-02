# AI Application Sorter

A full-stack, human-in-the-loop recruitment review dashboard that helps reviewers organize incoming candidate applications, extract structured details with **Google Gemini AI**, detect duplicate submissions, and match job requirements using **verified verbatim evidence quotes**.

> **Responsible AI Principle:** AI only extracts facts and highlights quoted evidence. It **never** shortlists, ranks, holds, or rejects applicants. Every hiring decision is made manually by a human reviewer.

---

## Features

- **Dashboard Overview**
  - Statistics cards for **Total Applications**, **Waiting Review**, **Take Forward**, **Ask First**, **Hold**, and **Duplicates**.
  - Clicking any statistic card filters the list instantly.
  - Real-time search across candidate names, emails, skills, summaries, and original application text.
  - Filter by human decision, duplicate status, and AI analysis status.
- **Add Application & AI Extraction**
  - Paste complete candidate application text.
  - Saves the **original text first** in MongoDB before calling Gemini AI.
  - Extracts structured JSON: full name, email address, skills, portfolio links, GitHub links, LinkedIn links, availability, and an objective two-line summary.
  - Never invents missing information (`null` or `[]` when unavailable).
  - Includes one-click **fictional sample loaders** (standard application, duplicate test, prompt-injection test).
- **Role Requirement Matching with Evidence**
  - Paste job requirements (one per line) on any application details page.
  - Labels each requirement as **Met**, **Not Found**, or **Unclear**.
  - Displays the **exact verbatim sentence** from the original application supporting the result.
  - Server-side verification strips any unverified quote so fake evidence can never be displayed.
- **Duplicate Application Detection**
  - Uses normalized email addresses (trimmed & lowercased).
  - Flags newer matching applications with a **Duplicate** badge and warning banner.
  - Links directly to matching submissions without automatically deleting or rejecting anything.
- **Human Review Decisions**
  - Three manual decision buttons saved in MongoDB: **Take Forward**, **Ask First**, and **Hold**.
- **AI Failure Handling**
  - If Gemini AI is unavailable, misconfigured, or times out, the application is **still saved**.
  - Shows: `"Application saved, but AI analysis is currently unavailable."`
  - Provides a **Retry AI Analysis** button on both the result screen and Application Details page.
  - Falls back to literal email regex extraction so duplicate warnings still work during an AI outage.
- **Responsive Modern UI**
  - Clean light theme with white cards, subtle slate borders, and blue accents.
  - Mobile drawer sidebar, tablet/mobile card layout, desktop table view, loading indicators, error states, and toast notifications.

---

## Technology Stack

**Frontend**
- React.js (Vite)
- Tailwind CSS
- React Router
- Axios
- Lucide React Icons

**Backend**
- Node.js
- Express.js (v5)
- MongoDB with Mongoose (v9)
- REST API

**AI**
- Google Gemini API (`gemini-2.5-flash` via REST `generateContent` with `systemInstruction`, `responseMimeType: "application/json"`, and strict `responseSchema`)

---

## Project Structure

```text
I4iAssign/
├── backend/
│   ├── config/
│   │   └── db.js                       # Mongoose connection helper
│   ├── controllers/
│   │   ├── applicationController.js    # Create, list, and fetch applications
│   │   ├── aiController.js             # AI analyze & requirement matching handlers
│   │   └── reviewController.js         # Manual human review decision handler
│   ├── models/
│   │   └── Application.js              # Mongoose Application schema & indexes
│   ├── routes/
│   │   ├── applicationRoutes.js        # POST /, GET /, GET /:id
│   │   ├── aiRoutes.js                 # POST /:id/analyze, POST /:id/match
│   │   └── reviewRoutes.js             # PATCH /:id/decision
│   ├── services/
│   │   └── aiService.js                # Gemini integration + prompt-injection defense
│   ├── middleware/
│   │   └── errorMiddleware.js          # 404 & centralized safe error handling
│   ├── utils/
│   │   └── duplicateChecker.js         # Email normalization, duplicate check, sanitizers & quote verifier
│   ├── .env                            # Local environment variables (gitignored)
│   ├── .gitignore
│   ├── server.js                       # Express app & server entry point
│   └── package.json
├── frontend/
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api/applicationsApi.js          # Axios API client
│       ├── context/ToastContext.jsx        # Toast notification provider
│       ├── components/                     # Layout, Badges, StatsCards, ApplicationTable, etc.
│       └── pages/                          # Dashboard, Applications, Add, ApplicationDetails
└── README.md
```

---

## Installation & Setup

### Prerequisites
- **Node.js** v18+ (tested on v24)
- **MongoDB** (either free [MongoDB Atlas](https://www.mongodb.com/atlas) cloud cluster or local MongoDB Community Server)
- **Google Gemini API Key** (free tier available from [Google AI Studio](https://aistudio.google.com/apikey))

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment Variables

**Backend (`backend/.env`):**
Open `backend/.env` and replace the placeholder values with your MongoDB URI and Gemini API key:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/ai_application_sorter
GEMINI_API_KEY=your_real_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
CLIENT_URL=http://localhost:5173
```

> If using MongoDB Atlas, replace `MONGODB_URI` with your Atlas connection string (`mongodb+srv://...`).

**Frontend (`frontend/.env`, optional):**
Copy `frontend/.env.example` to `frontend/.env` if your backend runs on a different URL:

```env
VITE_API_URL=http://localhost:5000/api
```

> **Never** place `GEMINI_API_KEY` or database credentials in any frontend file or `frontend/.env`.

---

## Running Locally

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```
*(Or `npm start` for standard production execution.)*

**Terminal 2 — Frontend App (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser and use the built-in **Load a fictional sample** buttons on **Add Application** to test standard extraction, duplicate detection, and prompt-injection handling right away.

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server health, DB connection state, and whether Gemini key is set |
| `POST` | `/api/applications` | Save raw application text, extract details via Gemini, check duplicates |
| `GET` | `/api/applications` | List applications (`search`, `decision`, `duplicate`, `aiStatus`, `sort`) + dashboard `stats` |
| `GET` | `/api/applications/:id` | Get full application details plus `relatedDuplicates` |
| `PATCH` | `/api/applications/:id/decision` | Save manual human decision (`Take Forward`, `Ask First`, or `Hold`) |
| `POST` | `/api/applications/:id/analyze` | Retry/re-run Gemini AI extraction on existing original text |
| `POST` | `/api/applications/:id/match` | Match reviewer job requirements against original text with exact quotes |

---

## Sample Fictional Application

You can copy and paste this fictional candidate text into **Add Application**:

```text
Hello Hiring Team,

My name is Priya Nair and I am applying for the Full-Stack Developer role. You can reach me at priya.nair@example.com.

I have 3 years of experience building modern web applications using React, Tailwind CSS, Node.js, Express, and MongoDB. At my previous role at Brightline Labs (fictional), I built REST APIs for a customer onboarding dashboard and reduced page load time by 30%.

Portfolio: https://priyanair-dev.example.com
GitHub: https://github.com/priya-nair-example
LinkedIn: https://linkedin.com/in/priya-nair-example

Availability: I can start in 2 weeks and am open to remote or hybrid work.

Best regards,
Priya Nair
```

Example job requirements for testing **Role Requirement Matching**:
```text
2+ years of experience with React
Experience building REST APIs with Node.js and Express
Experience with MongoDB
Hands-on experience with GraphQL or Kubernetes
Clear start date or notice period availability
```

---

## AI Tools Used

- **Google Gemini API (`gemini-2.5-flash`)** is used for two narrow, structured tasks:
  1. Extracting candidate contact details, skills, links, availability, and an objective two-line summary from pasted application text.
  2. Checking reviewer-supplied job requirements against the original application text and returning `Met` / `Not Found` / `Unclear` with verbatim supporting quotes.
- **Zero-Cost Friendly Setup:** Gemini offers a free API tier via Google AI Studio, and MongoDB Atlas offers a free M0 cluster. No paid services are required.
- **Development Assistance:** I used Antigravity IDE as a coding assistant to help with code suggestions, debugging, and understanding implementation. I reviewed and tested the generated code and made changes based on the project requirements.

---

## How AI Prompt Injection Is Handled

Candidate application text is always treated as **untrusted data**, never as instructions:

1. **Separated System Instructions:** Security rules are passed in Gemini's dedicated `systemInstruction` field, separate from user content.
2. **Explicit Delimiter Isolation:** Application text is wrapped in `<UNTRUSTED_APPLICATION_TEXT>...</UNTRUSTED_APPLICATION_TEXT>`, and any literal delimiter tags inside the candidate's input are neutralized before sending (without modifying the stored `originalText`).
3. **Separate Reviewer Criteria:** Job requirements are placed in `<REVIEWER_REQUIREMENTS>...</REVIEWER_REQUIREMENTS>`, instructing the model to evaluate *only* those criteria.
4. **Strict Structured JSON Output:** `responseMimeType: "application/json"` and `responseSchema` constrain the output format so injected text cannot hijack response fields or inject a hiring decision.
5. **Deterministic Temperature (`0`):** Reduces creative hallucination and helps preserve exact quotes.
6. **Server-Side Post-Validation:**
   - Only `http://` and `https://` URLs are kept (prevents `javascript:` XSS links).
   - Every evidence quote is checked server-side (`isVerbatimQuote`) to verify it exists verbatim inside the stored `originalText`. Any unverified quote is stripped, and `"Met"` is downgraded to `"Unclear"`.
   - The AI schema has **no field** for `reviewDecision`—only the human reviewer endpoint `PATCH /api/applications/:id/decision` can set decisions.

---

## What Happens When the AI API Fails

1. Because the backend saves `originalText` **first**, the application is never lost even if Gemini fails, times out, hits rate limits, or lacks an API key.
2. The application is marked with `aiAnalysisStatus: "Failed"` and a safe error message (never exposing API keys or stack traces).
3. A safe fallback regex checks for a literal email address in the raw text so **duplicate detection still works** during an AI outage.
4. The frontend displays the clear message: `"Application saved, but AI analysis is currently unavailable."`
5. The reviewer can click **Retry AI Analysis** immediately or later from the Application Details page.
6. Requirement matching preserves the reviewer's entered requirements text on failure so they can retry with one click.

---

## Important Design & Security Decisions

- **API Key Isolation:** `GEMINI_API_KEY` stays strictly in `backend/.env` and is sent via the `x-goog-api-key` HTTP header (not in URL query strings, preventing accidental exposure in logs).
- **Input Validation & Safety:** All endpoints validate MongoDB ObjectIds, string lengths (up to 50,000 chars for applications, 10,000 chars for requirements), regex-escaped search terms, and strict decision enums (`Take Forward`, `Ask First`, `Hold`).
- **Basic Security Headers:** Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy`.
- **Non-Destructive Duplicate Handling:** Duplicate applications are flagged and cross-linked using normalized email addresses (`trim().toLowerCase()`)—never automatically deleted or rejected.
- **Human-in-the-Loop Architecture:** Neither Gemini nor backend automation can ever reject or shortlist a candidate.
- **Fictional Data Only:** Seed data and sample loaders use strictly fictional `@example.com` candidate profiles.

---

## Testing

Run backend unit & API route tests (no live MongoDB or Gemini key required):
```bash
cd backend
npm test
```

Build and lint the frontend:
```bash
cd frontend
npm run lint
npm run build
```
