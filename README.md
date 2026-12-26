# Krikbuzz Live

A full-stack, real-time cricket match platform built across 10 incremental stages — featuring live simulated scoring, persistent WebSocket broadcasting with multi-batch replay, virtual over-run predictions & leaderboard, moderated fan chat, and grounded AI commentary & Q&A.

> **Entertainment Notice:** Predictions and leaderboard points are strictly free virtual entertainment points with **no monetary value**. There is no betting, gambling, payment, or cash reward system.

---

## 1. Key Features

- **UI Foundation & Themes (Stage 1):** React 18 + Vite 6 + React Router 6 + CSS Modules, Poppins typography, persistent Light/Dark mode with a custom SVG cricket-ball toggle.
- **Home & Persistent Live Score Banner (Stage 2):** Full-bleed dark stadium Intro page for logged-out visitors, authenticated Home page with match cards, Day/Night stadium hero banners, and a pinned navy `LiveScoreBanner` shared across every app route.
- **Authentication & OTP (Stage 3):** Express + MongoDB + JWT + `bcryptjs` (12 rounds), 6-digit email OTP verification for signup and password reset, RBAC (`fan` / `admin`), forgot-password validation rejecting unregistered emails and password reuse.
- **Cricket Scoring Engine (Stage 4):** Pure ESM scoring engine implementing legal vs. illegal deliveries, extras (`wide`, `no-ball`, `bye`, `leg-bye`), wickets, strike rotation, over completion, batter/bowler stats, run rate, economy, and Match Centre / Scorecard views.
- **Database & Automatic Ball Simulator (Stage 5):** Continuous MongoDB-persisted `demo` match generating deliveries every 3 seconds using atomic multi-document transactions, monotonic `sequenceNumber`, distributed lease lock, innings/cycle transitions, and restart recovery.
- **WebSocket Real-Time Broadcasting (Stage 6):** `ws` server at `/ws?matchId=demo&since=0` with heartbeat, 500-ball paginated replay, latest-120 initial sync, stale-snapshot guard, gap recovery via REST, automatic exponential-backoff reconnection, and `ConnectionStatus` badge.
- **Predictions Engine & Leaderboard (Stage 7):** Free over-run bucket predictions (`0-5`, `6-10`, `11+`), locked on the first delivery of the over, idempotent server-side scoring (`10` exact / `3` adjacent / `0` otherwise), live MongoDB leaderboard aggregation, and WebSocket events.
- **Fan Chat & Community (Stage 8):** Match-isolated real-time chat persisted in MongoDB, JWT-derived identity, DB-backed rate limit (`5` msgs / `10s` / user), deterministic + optional LLM content moderation (`422` on block, never broadcast), and admin message removal.
- **AI Commentary & Ask the Match (Stage 9):** Asynchronous post-persist ball commentary with deterministic fallback and `commentary_generated` WebSocket event, plus grounded `POST /api/matches/:id/ask` assistant with prompt-injection & future-outcome guardrails.
- **Production Readiness (Stage 10):** Enhanced `GET /api/health`, security hardening, SPA rewrite config (`vercel.json`), automated regression & load testing, and clean production build.

---

## 2. Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router 6, Lucide React, CSS Modules |
| **Backend** | Node.js (ESM), Express 4, `ws` (WebSocket), `helmet`, `cors`, `express-rate-limit` |
| **Database** | MongoDB Atlas / Mongoose 8 (transactions, unique compound indexes, TTL/lease docs) |
| **Auth & Mail** | JWT (`jsonwebtoken`), `bcryptjs`, `nodemailer` (SMTP OTP) |
| **AI (Optional)** | OpenAI-compatible Chat Completions / Moderations API with deterministic grounded fallback |
| **Testing & Lint** | Built-in `node --test`, ESLint 9 |

---

## 3. Project Structure

```text
criket/
├── public/images/                 # Stadium hero banners & intro backdrop
├── src/
│   ├── components/                # common, navigation, live-banner, layout, auth, match, home
│   ├── context/                   # ThemeContext, AuthContext, MatchContext (+ *Object.js)
│   ├── hooks/                     # useTheme, useAuth, useMatch, useMatchWebSocket
│   ├── pages/                     # Intro, Home, LiveMatch, Scorecard, Predictions, Leaderboard,
│   │                              # FanChat, AIAssistant, Profile, Settings, Login, Signup, ForgotPassword
│   ├── routes/                    # AppRoutes, ProtectedRoute
│   ├── services/                  # apiClient, authService, matchService, websocketService,
│   │                              # predictionService, chatService, aiService, scoringEngine/
│   └── styles/                    # tokens.css, global.css
├── server/
│   ├── src/
│   │   ├── config/                # env, db
│   │   ├── middleware/            # authMiddleware, errorMiddleware
│   │   ├── models/                # User, OtpCode, Match, Ball, SimulatorState, Prediction, ChatMessage
│   │   ├── routes/                # healthRoutes, authRoutes, matchRoutes, predictionRoutes, chatRoutes, aiRoutes
│   │   ├── services/              # matchSimulator, wsBroadcaster, predictionScoring, predictionService,
│   │   │                          # moderationService, aiService, matchContextService, commentaryService, askMatchService
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                     # predictionScoring.test.js, stage8And9.test.js
│   └── .env.example
├── .env.example
├── vercel.json
└── package.json
```

---

## 4. Local Setup & Run Commands

### Install dependencies
```bash
npm install
npm install --prefix server
```

### Environment files
Copy `.env.example` → `.env` (frontend) and `server/.env.example` → `server/.env` (backend), then configure:

- `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — Strong random secret
- `CLIENT_ORIGIN` — Frontend origin (e.g. `http://localhost:5173`)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — SMTP credentials for OTP emails
- `SIMULATOR_INTERVAL_MS` — Optional simulator tick interval (default `3000` ms)
- `AI_API_KEY`, `AI_API_BASE_URL`, `AI_MODEL`, `AI_MODERATION_ENABLED` — Optional LLM settings (app runs safely on grounded deterministic fallback when omitted)

### Start development servers
```bash
# Terminal 1 — Backend API + Simulator + WebSocket (http://localhost:5000)
npm run dev --prefix server

# Terminal 2 — Frontend Vite dev server (http://localhost:5173)
npm run dev
```

Vite automatically proxies `/api` and `/ws` to `http://localhost:5000`.

### Build & lint
```bash
npm run lint
npm run build
npm run preview
```

---

## 5. Key API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server, DB, WebSocket, simulator, and AI status |
| `POST` | `/api/auth/signup/request-otp` | Public | Request 6-digit registration OTP |
| `POST` | `/api/auth/signup` | Public | Verify OTP and create `fan` account |
| `POST` | `/api/auth/login` | Public | Authenticate and issue JWT |
| `POST` | `/api/auth/forgot-password/request-otp` | Public | Send reset OTP (404 if email does not exist) |
| `POST` | `/api/auth/forgot-password/reset` | Public | Verify OTP and reset password (blocks reuse) |
| `GET` | `/api/auth/me` | JWT | Return authenticated user profile |
| `GET` | `/api/matches` | Public | List matches |
| `GET` | `/api/matches/:id` | Public | Full authoritative match snapshot |
| `GET` | `/api/matches/:id/balls?since=:seq` | Public | Ordered persisted deliveries after `:seq` |
| `POST` | `/api/matches/:id/simulate` | Admin | Start/stop/control match simulator |
| `POST` | `/api/matches/:id/predictions` | JWT | Submit over-run prediction (`0-5`, `6-10`, `11+`) |
| `GET` | `/api/matches/:id/predictions/me` | JWT | Current user's prediction for an over |
| `GET` | `/api/matches/:id/predictions/status` | Public/JWT | Upcoming over, lock status, user selection |
| `GET` | `/api/matches/:id/predictions` | Public | Aggregate bucket counts (no private user rows) |
| `GET` | `/api/matches/:id/leaderboard` | Public | Ranked virtual points leaderboard |
| `GET` | `/api/matches/:id/chat` | Public | Recent approved chat messages (chronological) |
| `GET` | `/api/matches/:id/chat/history` | Public | Paginated chat history (`?limit=&before=`) |
| `POST` | `/api/matches/:id/chat` | JWT | Post moderated chat message (5 msgs / 10s limit) |
| `DELETE` | `/api/matches/:id/chat/:messageId` | Admin | Remove chat message and broadcast removal |
| `POST` | `/api/matches/:id/ask` | JWT | Grounded AI cricket Q&A (`Ask the Match`) |

---

## 6. WebSocket Protocol

Connect to: `/ws?matchId=demo&since=<lastSequenceNumber>`

**Server → Client message types:**
- `connected` — Connection handshake and replay metadata
- `ball` — Persisted delivery `{ type, matchId, seq, data }`
- `replay_complete` — Sent after paginated replay catches up
- `commentary_generated` — Grounded ball commentary `{ type, matchId, seq, commentary }`
- `prediction_open` / `prediction_locked` / `prediction_scored` / `leaderboard_updated`
- `chat_message` / `chat_message_removed`
- `error` — Safe structured error message

---

## 7. Running Automated Tests

```bash
# Stage 4: Cricket scoring engine
npm test

# Stage 7: Prediction scoring engine
node --test server/tests/predictionScoring.test.js

# Stages 8 & 9: Content moderation, commentary fallback, grounded Ask-the-Match
node --test server/tests/stage8And9.test.js
```

---

## 8. Security & Deployment Notes

- **Secrets:** Never commit `.env` or `server/.env`. Rotate any credentials accidentally shared during development.
- **Deployment:**
  - **Frontend:** Deploy root to Vercel using `vercel.json` (SPA rewrite fallback). Set `VITE_API_BASE_URL` and `VITE_WS_URL`.
  - **Backend:** Deploy `server/` to Render / Railway / Fly.io with `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, and SMTP vars.
  - **Database:** MongoDB Atlas with IP access restricted appropriately for the backend host.
- **Known Limitations:**
  - Without `AI_API_KEY`, commentary and Ask the Match run on deterministic grounded fallbacks.
  - Without Redis Pub/Sub, WebSocket broadcasting is single-instance (chat rate limiting and simulator locking are already MongoDB-backed for multi-instance safety).
