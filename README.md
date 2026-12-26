<div align="center">

# 🏏 KRIKBUZZ LIVE

### **Every Ball. Every Emotion. Real-Time Cricket Reimagined.**

A full-stack, real-time cricket match platform combining an authentic cricket scoring engine, continuous MongoDB-persisted match simulation, resilient WebSocket broadcasting with multi-batch replay, free entertainment over-run predictions, moderated fan chat, grounded AI Q&A, and bilingual **English & Tamil** two-person audio commentary.

<p>
  <img src="https://img.shields.io/badge/React-18.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 18.3.1" />
  <img src="https://img.shields.io/badge/Vite-6.0.7-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6.0.7" />
  <img src="https://img.shields.io/badge/Express-4.21.2-151515?style=for-the-badge&logo=express&logoColor=white" alt="Express 4.21.2" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose%208.9.5-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB Mongoose 8.9.5" />
  <img src="https://img.shields.io/badge/WebSocket-ws%208.23.4-2457A6?style=for-the-badge" alt="WebSocket ws 8.23.4" />
  <img src="https://img.shields.io/badge/Audio-Web%20Speech%20%26%20Web%20Audio-D62828?style=for-the-badge" alt="Web Speech and Web Audio API" />
  <img src="https://img.shields.io/badge/License-MIT-157A4A?style=for-the-badge" alt="MIT License" />
</p>

<p>
  <a href="https://github.com/Loahith/KRIKBUZZ_LIVE"><strong>GitHub Repository</strong></a>
  ·
  <a href="#-key-features">Features</a>
  ·
  <a href="#-system-architecture">Architecture</a>
  ·
  <a href="#-api-documentation">API Reference</a>
  ·
  <a href="#-installation--local-setup">Local Setup</a>
</p>

</div>

---

> **Entertainment Notice:** Over-run predictions and leaderboard points are strictly **free virtual entertainment points with no monetary value**. Krikbuzz Live has zero betting, gambling, entry fees, deposits, or cash rewards.

---

## Table of Contents

- [Project Overview](#-project-overview)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Project Structure](#-project-structure)
- [Installation & Local Setup](#-installation--local-setup)
- [Environment Variables](#-environment-variables)
- [API Documentation](#-api-documentation)
- [Real-Time WebSocket System](#-real-time-websocket-system)
- [AI & Bilingual Audio Commentary](#-ai--bilingual-audio-commentary)
- [Database Design](#-database-design)
- [Security & Reliability](#-security--reliability)
- [Event Visual Assets & Screenshots](#-event-visual-assets--screenshots)
- [Testing & Development](#-testing--development)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License & Acknowledgements](#-license--acknowledgements)

---

## 🎯 Project Overview

**Krikbuzz Live** is a modern, mobile-first real-time cricket web platform engineered incrementally across 10 full-stack stages.

- **What problem it solves:** Most sample cricket apps show static mock scores with no real scoring rules, no recovery when connections drop, and no interactive fan experience. Krikbuzz Live runs a true cricket state machine with atomic persistence, ordered WebSocket replay, and live multi-modal fan engagement.
- **What makes it different:**
  - Authentic cricket scoring engine handling legal vs. illegal deliveries, extras, wickets, strike rotation, over completion, and Powerplay rules.
  - Self-healing real-time broadcasting with monotonic `sequenceNumber` tracking, 500-ball paginated replay, and stale-snapshot guards.
  - Two-person **English & Tamil (`தமிழ்`)** radio-style audio commentary (**RJ Balaji** & **Samantha**) with a custom phrase-level speech delivery engine, FIFO non-colliding queue, and contextual match awareness.
  - Grounded **Ask the Match** AI assistant that answers strictly from verified MongoDB state and refuses future-outcome speculation or prompt injections.
- **Intended users:** Cricket fans, full-stack developers, engineering students, and recruiters exploring real-time distributed web architecture.

---

## ✨ Key Features

| Module | Implemented Capabilities |
| --- | --- |
| **Live Scoreboard & Persistent Banner** | Pinned navy broadcast banner across every route showing live score, overs, run rate, latest delivery, and 1st-innings score during chases. Dedicated Match Centre with live **2nd-Innings Chase Bar** (`runs needed`, `balls left`, `Target`, `RRR`) and `POWERPLAY (1–6)` badge. |
| **Cricket Scoring Engine** | Pure ESM module computing normal runs (`DOT`, `1`, `2`, `3`, `FOUR`, `SIX`), extras (`wide`, `no-ball`, `bye`, `leg-bye`, combined extras), wickets (`bowled`, `caught`, `lbw`, `run out`, `stumped`, `hit wicket`), strike rotation, maidens, strike rate, economy rate, and innings completion. |
| **Auto Match Simulator** | Continuous MongoDB-persisted `demo` match (India vs Australia T20, 5s ball cadence by default) using atomic multi-document transactions, monotonic `sequenceNumber`, distributed lease lock, innings transitions, and automatic cycle resets while preserving database history. |
| **Real-Time WebSocket & Replay** | Dedicated `ws` server (`/ws?matchId=demo&since=:seq`) with ping/pong heartbeat, latest-120 initial sync, paginated 500-ball historical replay, live buffering during replay, REST gap recovery, and automatic exponential-backoff reconnection. |
| **Auth, OTP & RBAC** | Signup & forgot-password with 6-digit email OTP verification (`nodemailer`), `bcryptjs` hashing (12 rounds), JWT authentication, role-based authorization (`fan` / `admin`), duplicate/invalid email rejection, and password-reuse prevention on reset. |
| **Over-Run Predictions & Leaderboard** | Free predictions (`0–5`, `6–10`, `11+` runs), locked immediately on the first delivery of the over (including wide/no-ball), idempotent server-side scoring (`10` exact / `3` adjacent / `0` otherwise), cycle-scoped recent predictions, and live MongoDB leaderboard respecting user privacy. |
| **Moderated Fan Chat** | Match-isolated real-time chat persisted in MongoDB, JWT-derived identity, MongoDB-backed sliding rate limit (`5` msgs / `10s` / user), deterministic + optional LLM content moderation (`422` on block, never broadcast), and admin message removal. |
| **AI Commentary & Ask the Match** | Asynchronous post-persist ball commentary (`commentary_generated` WS event), **G2 AI Innings Summary** with 3 grounded highlights on innings end (`innings_summary` WS event), plus grounded `POST /api/matches/:id/ask` Q&A with prompt-injection guards, future-outcome uncertainty handling, and honest missing-data refusals. |
| **Bilingual Audio Commentary** | Browser-native **English & Tamil** two-commentator booth (**RJ Balaji** & **Samantha**) with phrase-level prosody chunking, event-based emotions, over-context lines (`LAST_OVER`, `TWO_OVERS_LEFT`, `POWERPLAY_END`, `CHASE_UPDATE`), `MATCH_WIN` / `INNINGS_BREAK` lines, and a FIFO queue so both speakers finish before the next ball. |
| **Cricket-Themed UI & Interactions** | Ball-only custom desktop cursor (auto-disabled on touch/inputs/reduced-motion), 17-icon custom cricket SVG library, 5 cricket loaders, pitch scroll indicator, interactive top-view **Field View**, **Day / Night** cricket-ball theme toggle, transparent center pop-ups (**SIX**, **FOUR**, **WICKET**, **INDIA WINS**, **AUSTRALIA WINS**) with 32-piece party-popper confetti, and optional Web Audio stump-crash SFX (off by default). |
| **User Profile, Notifications & Settings** | MongoDB-backed settings (`GET`/`PUT /api/settings`) with Appearance, 7 live browser + **in-app Header bell notifications** (with unread count badge & clear button), Data Saver controls, real Account Privacy (including leaderboard hiding), and Timezone/12h–24h formatting — all using the cricket-ball toggle. Profile displays real prediction stats, rank, accuracy, recent activity, and preference snapshot. |
| **Interactive Product Walkthrough** | 15-step cross-page guided tour (`ProductTour`) with emerald/gold spotlight ring, scroll lock, fixed bottom description card (`End Tour` & `Next` / `Finish`), completion screen, Header `(?)` & Settings replay, and `localStorage` persistence. |
| **Admin Panel & RBAC** | Dedicated `/admin/login` & `/admin` dark-navy/emerald SaaS dashboard with `moderator`, `admin`, and `super_admin` roles: live MongoDB Overview, User Management (search, suspend/reactivate, chat mute, roles, delete), Simulator Start/Pause, Teams, Commentary, AI Status, Chat Moderation, Predictions & Leaderboard, Reports, Live Announcements, Immutable Audit Logs, and System Settings. |

---

## 🧰 Technology Stack

| Layer | Technologies & Verified Versions |
| --- | --- |
| **Frontend** | React `^18.3.1`, React DOM `^18.3.1`, React Router DOM `^6.28.1`, Lucide React `^0.469.0`, CSS Modules, Poppins Typography |
| **Build & Lint** | Vite `^6.0.7`, ESLint `^9.17.0`, `eslint-plugin-react` `^7.37.2`, `eslint-plugin-react-hooks` `^5.0.0`, `eslint-plugin-react-refresh` `^0.4.16` |
| **Backend** | Node.js (ESM), Express `^4.21.2`, `dotenv` `^16.4.7`, `cors` `^2.8.5`, `helmet` `^8.0.0`, `express-rate-limit` `^7.5.0` |
| **Database** | MongoDB (Atlas or local), Mongoose `^8.9.5` (transactions, unique compound indexes, lease locking) |
| **Real-Time** | WebSocket (`ws` `^8.23.4`) with Vite `/ws` dev proxy |
| **Auth & Email** | `jsonwebtoken` `^9.0.2`, `bcryptjs` `^2.4.3`, `nodemailer` `^11.1.0` |
| **AI / LLM (Optional)** | OpenAI-compatible Chat Completions & Moderations API via `fetch` with timeouts, bounded retry, and deterministic grounded fallbacks |
| **Audio & Speech** | Browser **Web Speech API** (`window.speechSynthesis`) & **Web Audio API** (synthesized cricket SFX) |
| **Testing** | Node.js built-in test runner (`node --test`) |
| **Deployment Config** | Vercel SPA config (`frontend/vercel.json`) & environment examples for separate frontend/backend hosting |

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React 18 + Vite)"]
        UI["Pages & Cricket UI<br/>(LiveMatch, Scorecard, Predictions,<br/>Leaderboard, FanChat, AI, Profile, Settings)"]
        Ctx["Shared Contexts<br/>(Auth, Match, Settings, Theme)"]
        Audio["Speech Delivery Engine<br/>(RJ Balaji & Samantha + Web Audio SFX)"]
        WSClient["WebSocket Client<br/>(Exponential Backoff & Gap Recovery)"]
        UI --> Ctx
        UI --> Audio
        Ctx --> WSClient
    end

    subgraph Server["Backend (Express + ws)"]
        API["REST API Routes<br/>(/auth, /matches, /predictions,<br/>/chat, /ask, /settings, /health)"]
        MW["Security Middleware<br/>(Helmet, CORS, JWT, RBAC, Rate Limit)"]
        WSServer["WebSocket Broadcaster<br/>(/ws, Heartbeat, 500-Ball Replay)"]
        Sim["Auto Match Simulator<br/>(Distributed Lease Lock + Scoring Engine)"]
        Pred["Prediction Service<br/>(Auto-Lock & Idempotent Scoring)"]
        AI["AI & Moderation Services<br/>(Grounded Q&A, Async Commentary, Rules)"]
        API --> MW --> Pred
        MW --> AI
        Sim --> Pred
        Sim --> AI
        Sim --> WSServer
        Pred --> WSServer
        AI --> WSServer
    end

    subgraph Data["Persistence & External Providers"]
        DB[("MongoDB<br/>(8 Collections)")]
        SMTP["SMTP Server<br/>(OTP Emails)"]
        LLM["Optional OpenAI-Compatible API<br/>(Fallback When Unconfigured)"]
    end

    WSClient <-->|"/ws?matchId=demo&since=:seq"| WSServer
    Ctx <-->|"HTTP + JWT (/api/*)"| API
    Sim <-->|"Transactions"| DB
    API <--> DB
    Pred <--> DB
    MW --> SMTP
    AI -.->|"Optional"| LLM
```

- **Frontend (`frontend/`):** Renders a shared persistent shell (`Header`, `LiveScoreBanner`, navigation) with one shared WebSocket connection managed by `MatchContext`.
- **Backend (`backend/`):** Runs Express REST APIs, the `ws` broadcaster, and the background `matchSimulator` importing the shared pure cricket scoring engine from `frontend/src/services/scoringEngine/`.
- **MongoDB:** Stores users, OTPs, settings, match snapshots, every persisted ball, simulator lease state, predictions, and moderated chat messages.

---

## 📁 Project Structure

```text
KRIKBUZZ_LIVE/
├── backend/
│   ├── src/
│   │   ├── config/            # env.js, db.js
│   │   ├── controllers/       # authController.js, otpController.js
│   │   ├── data/              # demoMatchConfig.js (teams, squads, 5s interval)
│   │   ├── middleware/        # auth, error, rateLimit middleware
│   │   ├── models/            # User, UserSettings, Otp, Match, Ball, SimulatorState,
│   │   │                      # Prediction, ChatMessage, AuditLog, SystemSettings, Report
│   │   ├── routes/            # health, auth, match, prediction, chat, ai, settings, admin
│   │   ├── services/          # matchSimulator, ballGenerator, wsBroadcaster,
│   │   │                      # predictionScoring, predictionService, moderationService,
│   │   │                      # aiService, matchContextService, commentaryService,
│   │   │                      # inningsSummaryService, askMatchService
│   │   ├── utils/             # mailer.js, token.js, validation.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                 # predictionScoring.test.js, stage8And9.test.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   │   ├── icons/             # favicon.svg
│   │   └── images/            # intro-stadium-bg.jpg, welcome-hero*.jpg,
│   │                          # event-{six,four,wicket,india-wins,australia-wins}.png
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/          # AuthShell, OtpInput, PasswordField, ProtectedRoute
│   │   │   ├── common/        # Badge, Button, Card, ConnectionStatus, CricketBallToggle, PageHeader
│   │   │   ├── cricket/       # CricketIcons, CricketCursor, CricketScrollBar,
│   │   │   │                  # CricketLoader, CricketFieldMap, MatchEventOverlay
│   │   │   ├── home/          # MatchSection, QuickAccess
│   │   │   ├── layout/        # AppLayout, Header, MobileDrawer
│   │   │   ├── live-banner/   # LiveScoreBanner
│   │   │   ├── match-card/    # FeaturedMatchCard, MatchCard, UpcomingMatchCard
│   │   │   ├── match-centre/  # MatchScoreboard, AudioCommentaryPanel, BallTimeline,
│   │   │   │                  # BattingScorecard, BowlingScorecard
│   │   │   ├── navigation/    # DesktopNav, MobileBottomNav, NavLinkItem
│   │   │   └── tour/          # ProductTour (15-step interactive spotlight walkthrough)
│   │   ├── context/           # Auth, Match, Settings, Theme (+ *Object.js)
│   │   ├── data/              # liveMatchSeed.js, sampleLiveMatch.js, sampleMatches.js, tourSteps.js
│   │   ├── hooks/             # useAuth, useMatch, useMatchWebSocket, useSettings, useTheme
│   │   ├── pages/             # Intro, Home, LiveMatch, Scorecard, Predictions, Leaderboard,
│   │   │                      # FanChat, AIAssistant, Profile, Settings, Admin (Login & Panel),
│   │   │                      # Login, Signup, ForgotPassword, NotFound
│   │   ├── routes/            # AppRoutes.jsx
│   │   ├── services/          # api helpers, websocketService, audioBanter,
│   │   │                      # speechDeliveryEngine, cricketSounds, scoringEngine/
│   │   ├── styles/            # variables.css, reset.css, global.css
│   │   ├── utils/             # formatters.js, passwordStrength.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## 🚀 Installation & Local Setup

### Prerequisites
- **Node.js** `>= 20` (tested on Node `v24.x`)
- **npm** `>= 10`
- **MongoDB** (Atlas cluster or local instance supporting transactions / replica set)

### 1. Clone the repository
```bash
git clone https://github.com/Loahith/KRIKBUZZ_LIVE.git
cd KRIKBUZZ_LIVE
```

### 2. Install dependencies
```bash
npm install --prefix frontend
npm install --prefix backend
```

### 3. Configure environment variables
- Copy `backend/.env.example` → `backend/.env` and fill in `MONGODB_URI`, `JWT_SECRET`, and (optionally) `SMTP_*` / `AI_*` values.
- In local development, you do **not** need a `frontend/.env` file — Vite automatically proxies `/api` and `/ws` to `http://localhost:5000`.

### 4. Start both servers
```bash
# Terminal 1 — Backend API + Auto Simulator + WebSocket (http://localhost:5000)
npm run dev --prefix backend

# Terminal 2 — Frontend Vite dev server (http://localhost:5173)
npm run dev --prefix frontend
```

Open **`http://localhost:5173`** in your browser.

---

## 🔐 Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description | Example Placeholder |
| --- | :---: | --- | --- |
| `PORT` | Optional | HTTP & WebSocket server port | `5000` |
| `NODE_ENV` | Optional | Runtime environment | `development` |
| `MONGODB_URI` | **Yes** | MongoDB local or Atlas connection string | `your_mongodb_connection_string` |
| `JWT_SECRET` | **Yes** | Strong signing secret (min 32 characters) | `your_jwt_secret` |
| `JWT_EXPIRES_IN` | Optional | JWT token lifetime | `1d` |
| `CORS_ORIGIN` | Optional | Comma-separated allowed frontend origins | `http://localhost:5173` |
| `SIMULATOR_INTERVAL_MS` | Optional | Delay between simulated deliveries (ms) | `5000` |
| `SMTP_HOST` | Optional | SMTP server for real OTP emails | `smtp.gmail.com` |
| `SMTP_PORT` | Optional | SMTP port | `587` |
| `SMTP_SECURE` | Optional | Use TLS (`true`/`false`) | `false` |
| `SMTP_USER` | Optional | SMTP username | `your_email@example.com` |
| `SMTP_PASS` | Optional | SMTP app password | `your_smtp_password` |
| `SMTP_FROM` | Optional | Sender header for OTP emails | `"Krikbuzz Live <your_email@example.com>"` |
| `AI_API_KEY` | Optional | OpenAI-compatible API key (fallback used if unset) | `your_api_key` |
| `AI_API_BASE_URL` | Optional | OpenAI-compatible API base URL | `https://api.openai.com/v1` |
| `AI_MODEL` | Optional | Model identifier | `gpt-4o-mini` |
| `AI_PROVIDER` | Optional | Provider display label for `/api/health` | `openai` |
| `AI_MODERATION_ENABLED` | Optional | Enable external LLM moderation layer | `false` |

### Frontend (`frontend/.env` — production only)

| Variable | Required | Description | Example Placeholder |
| --- | :---: | --- | --- |
| `VITE_API_BASE_URL` | Optional | Backend base URL when hosted separately | `https://your-backend.example.com` |
| `VITE_WS_URL` | Optional | WebSocket URL when hosted separately | `wss://your-backend.example.com` |

> Never commit `.env` files or real credentials. All `.env` patterns are excluded in `.gitignore`.

---

## 📡 API Documentation

### System & Health
| Method | Endpoint | Auth | Purpose |
| --- | --- | :---: | --- |
| `GET` | `/api/health` | Public | Server, MongoDB, WebSocket client count, simulator, and AI status |

### Authentication & OTP (`/api/auth`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | :---: | --- |
| `POST` | `/api/auth/signup/request-otp` | Public | Send 6-digit registration OTP |
| `POST` | `/api/auth/signup/verify-otp` | Public | Verify OTP and create `fan` account |
| `POST` | `/api/auth/signup` | Public | Direct signup (validated, default role `fan`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `POST` | `/api/auth/forgot-password/request-otp` | Public | Send reset OTP (`404` if email does not exist) |
| `POST` | `/api/auth/forgot-password/reset` | Public | Verify OTP and set new password (rejects reusing old password) |
| `GET` | `/api/auth/me` | JWT | Return authenticated user profile |

### Matches & Simulator (`/api/matches`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | :---: | --- |
| `GET` | `/api/matches` | Public | List available matches |
| `GET` | `/api/matches/:id` | Public | Authoritative full match snapshot |
| `GET` | `/api/matches/:id/balls?since=:seq` | Public | Ordered persisted deliveries after `:seq` |
| `POST` | `/api/matches/:id/simulate` | Admin | Control the match simulator |

### Predictions & Leaderboard (`/api/matches/:id`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | :---: | --- |
| `POST` | `/api/matches/:id/predictions` | JWT | Submit over-run prediction (`0-5`, `6-10`, `11+`) |
| `GET` | `/api/matches/:id/predictions/me` | JWT | Authenticated user's predictions (cycle-scoped; optional `?innings=&over=`) |
| `GET` | `/api/matches/:id/predictions/status` | JWT | Active over lock state and user's prediction |
| `GET` | `/api/matches/:id/predictions` | Public | Aggregate bucket counts only (no private user rows) |
| `GET` | `/api/matches/:id/leaderboard` | Public | Live ranked leaderboard (respects `privacy.showOnLeaderboard`) |

### Fan Chat & AI (`/api/matches/:id`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | :---: | --- |
| `GET` | `/api/matches/:id/chat` | Public | Recent approved chat messages (chronological) |
| `GET` | `/api/matches/:id/chat/history` | Public | Paginated chat history (`?limit=&before=`) |
| `POST` | `/api/matches/:id/chat` | JWT | Post moderated chat message (`5` msgs / `10s`, `422` on block) |
| `DELETE` | `/api/matches/:id/chat/:messageId` | Admin | Soft-remove message and broadcast removal |
| `POST` | `/api/matches/:id/ask` | JWT | Grounded AI cricket Q&A (`Ask the Match`) |

### User Settings (`/api/settings`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | :---: | --- |
| `GET` | `/api/settings` | JWT | Retrieve settings for current user (auto-creates defaults) |
| `PUT` | `/api/settings` | JWT | Validate and update settings strictly for `req.user._id` |

### Admin Panel (`/api/admin`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | :---: | --- |
| `GET` | `/api/admin/overview` | Staff | Real-time MongoDB platform KPIs, health & recent audit logs |
| `GET` | `/api/admin/users` | Staff | Paginated user list with search, role & status filters |
| `PATCH` | `/api/admin/users/:id/status` | Admin | Suspend or reactivate user accounts (audited) |
| `PATCH` | `/api/admin/users/:id/role` | Admin | Update user roles (`super_admin` assignment restricted to `super_admin`) |
| `PATCH` | `/api/admin/users/:id/chat-restriction` | Staff | Mute or restore chat access for a user |
| `DELETE` | `/api/admin/users/:id` | Admin | Permanently delete user account (audited) |
| `GET` | `/api/admin/matches` | Staff | List matches and simulator status |
| `POST` | `/api/admin/matches/:id/control` | Admin | Start, resume, or pause the live match simulator |
| `GET` | `/api/admin/matches/:id/balls` | Staff | Inspect persisted deliveries & commentary |
| `GET` | `/api/admin/teams` | Staff | View team squads |
| `GET` | `/api/admin/ai-status` | Staff | View AI configuration status & token usage (secrets hidden) |
| `GET` / `DELETE` | `/api/admin/chat`, `/api/admin/chat/:messageId` | Staff | Search chat messages and remove messages live over WS |
| `GET` | `/api/admin/predictions` | Staff | Inspect predictions & live leaderboard |
| `GET` / `PATCH` | `/api/admin/reports`, `/api/admin/reports/:id` | Staff | Review and resolve/dismiss reports |
| `POST` | `/api/admin/announcements` | Admin | Broadcast live platform announcement over WS |
| `GET` | `/api/admin/audit-logs` | Staff | Read-only immutable admin audit trail |
| `GET` / `PUT` | `/api/admin/settings` | Staff / Admin | View or update global platform feature controls |

> *Staff* = `moderator`, `admin`, or `super_admin`. *Admin* = `admin` or `super_admin`.

---

## ⚡ Real-Time WebSocket System

Connect endpoint: **`/ws?matchId=demo&since=<lastSequenceNumber>`**

- **Commit-then-broadcast:** Deliveries are written to MongoDB inside a transaction **before** broadcasting — unpersisted balls are never emitted.
- **Multi-batch historical replay:** Clients connecting with `since > 0` receive missed balls in paginated **500-ball batches** while live deliveries buffer safely, eliminating replay/live race gaps. Fresh clients (`since = 0`) receive the latest-120 optimization plus an authoritative HTTP snapshot.
- **Sequence safety:** Duplicate events (`seq <= lastSeq`) are ignored; gaps trigger REST recovery via `GET /api/matches/:id/balls?since=:seq`. Stale HTTP snapshots never overwrite newer live WebSocket data.
- **Automatic reconnection:** Exponential backoff with jitter and heartbeat ping/pong detects dropped clients cleanly.
- **Event types:** `connected`, `ball`, `replay_complete`, `commentary_generated`, `prediction_open`, `prediction_locked`, `prediction_scored`, `leaderboard_updated`, `chat_message`, `chat_message_removed`, `error`.

---

## 🎙️ AI & Bilingual Audio Commentary

### AI Features (`backend/src/services/`)
- **Async Ball Commentary (`commentaryService.js`):** Triggered fire-and-forget after DB commit with in-process deduplication. Uses an optional OpenAI-compatible LLM with a deterministic cricket template fallback when `AI_API_KEY` is absent or unavailable.
- **Ask the Match (`askMatchService.js`):** Answers live score, target, run rate, striker/bowler, top scorer, last wicket, previous over, and boundary queries strictly from verified MongoDB context (`matchContextService.js`). Refuses future-ball predictions, blocks prompt-injection attempts, and responds honestly when data is missing.
- **Shared Moderation (`moderationService.js`):** Deterministic abuse, threat, hate-speech, and spam rules (plus optional LLM moderation when enabled).

### Two-Person Audio Commentary (`frontend/src/services/`)
- **Commentators:** **RJ Balaji / RJ பாலாஜி** (Male — faster, high-energy) and **Samantha / சமந்தா** (Female — calmer, witty, expressive).
- **Languages:** Switch instantly between **English (`EN`)** and **Tamil (`தமிழ்`)**. Includes 108 curated dialogue pairs across `DOT`, `SINGLE`, `TWO`, `THREE`, `FOUR`, `SIX`, `WIDE`, `NO_BALL`, and `WICKET`, plus dynamic `INNINGS_BREAK`, `MATCH_WIN`, `LAST_OVER`, `TWO_OVERS_LEFT`, `POWERPLAY_END`, and `CHASE_UPDATE` lines.
- **Speech Delivery Engine (`speechDeliveryEngine.js`):** Uses phrase-level chunking, dynamic per-phrase pitch/rate curves, natural pauses, Chromium utterance-ref/cancel-yield safeguards, and a **FIFO playback queue** so both commentators finish before the next ball plays.
- **Provider Note:** Because the browser Web Speech API does not support SSML reliably across browsers, expressive prosody uses native `pitch`, `rate`, `volume`, and timed pauses. On Windows, **Microsoft Edge** provides natural Tamil voices (`Valluvar` & `Pallavi`) built in.

---

## 🗄️ Database Design

```mermaid
erDiagram
    USER ||--o| USER_SETTINGS : "has"
    USER ||--o{ PREDICTION : "submits"
    USER ||--o{ CHAT_MESSAGE : "writes"
    MATCH ||--o{ BALL : "records"
    MATCH ||--o| SIMULATOR_STATE : "tracks"
    MATCH ||--o{ PREDICTION : "scores"
    MATCH ||--o{ CHAT_MESSAGE : "hosts"

    USER {
        ObjectId _id
        string name
        string email UK
        string password
        string role
    }
    USER_SETTINGS {
        ObjectId userId UK
        string theme
        object notifications
        object dataSaver
        object privacy
        object timezone
    }
    MATCH {
        string matchId UK
        int cycleNumber
        int innings
        int totalRuns
        int wickets
        int legalBalls
        int lastSequenceNumber
    }
    BALL {
        string matchId
        int sequenceNumber UK
        int innings
        int overNumber
        int totalRuns
        string label
        string commentary
    }
    PREDICTION {
        string matchId
        int cycleNumber
        ObjectId userId
        int innings
        int overNumber
        string selectedBucket
        string status
        int awardedPoints
    }
    CHAT_MESSAGE {
        string matchId
        ObjectId userId
        string username
        string text
        string moderationStatus
    }
    OTP {
        string email
        string purpose
        string codeHash
        date expiresAt
    }
    SIMULATOR_STATE {
        string matchId UK
        string leaseOwner
        date leaseExpiresAt
        int lastSequenceNumber
    }
```

---

## 🛡️ Security & Reliability

- **Authentication & Authorization:** `bcryptjs` password hashing (12 rounds), signed JWT tokens, `authenticate` & `authorizeRoles('admin')` middleware.
- **Identity Integrity:** User identity for predictions, chat, and settings is always derived from `req.user._id` (verified JWT) — never trusted from request bodies.
- **Input Validation & Rate Limiting:** Strict server-side validation on auth, OTP, predictions, chat, AI Q&A, and settings. `express-rate-limit` protects auth/AI/predictions, and chat uses a MongoDB-backed sliding limit (`5` msgs / `10s` / user).
- **Headers & CORS:** `helmet` security headers, explicit `CORS_ORIGIN` allowlist, and safe error handling without leaking stack traces.
- **Secrets Protection:** `.env` files are gitignored; zero API keys are exposed in frontend bundles.

---

## 🎨 Event Visual Assets & Screenshots

Transparent broadcast pop-up assets included in `frontend/public/images/`:

<p align="center">
  <img src="frontend/public/images/event-six.png" width="150" alt="SIX graphic" />
  <img src="frontend/public/images/event-four.png" width="135" alt="FOUR graphic" />
  <img src="frontend/public/images/event-wicket.png" width="175" alt="WICKET graphic" />
  <img src="frontend/public/images/event-india-wins.png" width="145" alt="India Wins graphic" />
  <img src="frontend/public/images/event-australia-wins.png" width="145" alt="Australia Wins graphic" />
</p>

> Full-page desktop and mobile UI screenshots can be added under `docs/screenshots/` once captured from a live deployment.

---

## 🧪 Testing & Development

### Run Unit Tests
```bash
# Stage 4: Cricket scoring engine (12 tests)
npm test --prefix frontend

# Stage 9: Speech delivery engine & contextual commentary (7 tests)
node --test frontend/src/services/speechDeliveryEngine.test.js

# Stage 7: Prediction scoring & locking rules (9 tests)
node --test backend/tests/predictionScoring.test.js

# Stages 8 & 9: Content moderation, commentary fallback & grounded Q&A (10 tests)
node --test backend/tests/stage8And9.test.js
```

### Lint & Production Build
```bash
npm run lint --prefix frontend
npm run build --prefix frontend
npm run preview --prefix frontend
```

> Verified test status: **38/38 unit tests passing**, ESLint **0 errors / 0 warnings**, Vite production build succeeding cleanly.

---

## 🗺️ Roadmap

### ✅ Completed
- [x] Stages 1–2: UI Foundation, Day/Night themes, cricket-ball toggle, Home & persistent LiveScoreBanner
- [x] Stage 3: Auth, JWT, RBAC, and email OTP verification (signup & forgot password)
- [x] Stage 4: Pure cricket scoring engine, Match Centre, Scorecards, and Ball-by-Ball over grouping
- [x] Stage 5: MongoDB persistence, transactions, distributed lease lock, and automatic demo simulator
- [x] Stage 6: WebSocket broadcasting, 500-ball paginated replay, snapshot sync, and reconnection
- [x] Stage 7: Free over-run predictions, auto-lock, idempotent scoring, and live leaderboard
- [x] Stage 8: Moderated real-time Fan Chat with DB-backed rate limiting
- [x] Stage 9: Async AI commentary, grounded Ask the Match Q&A, and bilingual RJ Balaji & Samantha audio booth
- [x] Stage 10: Cricket theme transformation (custom cursor, SVG icons, loaders, SFX), Settings, Profile, and `frontend/` + `backend/` split
- [x] G2: AI Innings Summary with 3 grounded highlights (`innings_summary` WS event)
- [x] Interactive 15-Step Product Walkthrough (`ProductTour`) & Live In-App Bell Notifications
- [x] Complete Full-Stack Admin Panel (`/admin/login` & `/admin`) with RBAC, moderation, simulator controls, announcements, system settings & immutable audit logs

### 🚧 In Progress / Optional Enhancements
- [ ] Optional live LLM key configuration (add billing credits or switch to a free OpenAI-compatible provider in `backend/.env`)
- [ ] Full-page desktop & mobile screenshot gallery

### 🔮 Planned
- [ ] External live cricket match API integration
- [ ] Redis Pub/Sub adapter for multi-instance WebSocket horizontal scaling
- [ ] Optional Neural SSML TTS backend for studio-grade expressive audio

---

## 🤝 Contributing

1. **Fork** the repository on GitHub.
2. **Create a feature branch:** `git checkout -b feat/your-feature`
3. **Make your changes** following the existing folder structure and CSS Module conventions.
4. **Verify checks:** run the unit tests, `npm run lint --prefix frontend`, and `npm run build --prefix frontend`.
5. **Commit and open a Pull Request** with a clear summary of your changes.

---

## 📄 License & Acknowledgements

- **Developed by:** **Loahith V** — VSB Engineering College
- **License:** Distributed under the [MIT License](LICENSE). See `LICENSE` for full details.
- **Acknowledgements:** Built with [React](https://react.dev/), [Vite](https://vitejs.dev/), [Express](https://expressjs.com/), [Mongoose](https://mongoosejs.com/), [ws](https://github.com/websockets/ws), [Lucide Icons](https://lucide.dev/), [Nodemailer](https://nodemailer.com/), and the Web Speech / Web Audio APIs.

<div align="center">
  <sub>Developed by <strong>Loahith V</strong> · VSB Engineering College · <strong>Krikbuzz Live</strong></sub>
</div>
