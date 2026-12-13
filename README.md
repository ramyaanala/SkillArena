# 🏆 SkillArena — Student Task & Competition Platform

SkillArena is a high-performance, full-stack competition and skill evaluation portal designed for hosting timed programming challenges, technical quizzes, and project submission tournaments with real-time leaderboards, automated prize payouts, escrow vault tracking, and a **Zero-Default-Trust Host Admin Access Delegation** architecture.

---

## 🌟 Key Capabilities & Features

### 👑 1. Chief Super Administrator Console (`/super-admin`)
- **Executive Real-Time Analytics**: Real-time tracking of platform earnings, direct refund amounts, total prize amounts, active prize escrow, and net margins.
- **Centralized Access & Delegation Hub (`/super-admin/access-control`)**: Granular control over Host Admin capabilities (Student Directory, Individual Contest Management, Transaction Auditing, Contest Creation, and Prize Settlement).
- **Contest Lifecycle Management**: Draft, configure starting dates & times, entry fees, prize pools, and publish tournaments across Quiz, Coding, and Template formats.
- **Host Admin Provisioning & Governance**: Provision administrator credentials, toggle active/suspended statuses, and monitor access delegations.
- **Direct Refund & Prize Settle Engine**: One-click batch refunds to registered participants and instant winner prize distributions.
- **Live Transaction Audit Feed**: Real-time event log of deposits, contest enrollments, prize payouts, and refunds.

---

### 🛡️ 2. Host Administrator Workspace (`/dashboard` for `role: 'admin'`)
- **Executive Layout (Left Sidebar + Top Navbar)**: Matches the Super Admin interface structure while strictly scoped to assigned tournaments.
- **Zero-Default-Trust Gating**: Host Admins start with zero default access until Super Admin delegates specific tournaments or grants module privileges.
- **Contest Submissions & Grading**: Inspect student code submissions, evaluate quiz answers, and declare 1st place winners for delegated tournaments *(contest configuration editing is restricted to Super Admin)*.
- **Scoped Contest Analytics**: Live financial and operational metrics calculated strictly for the tournaments assigned to that administrator.
- **Student Directory Access (Optional)**: View student profiles and participation records when granted by Super Admin.

---

### 🎓 3. Student Competitor Arena (`/dashboard` for `role: 'customer'`)
- **Live Tournament Discovery**: Browse upcoming and active contests with entry fees, prize pools, and scheduled start dates & times.
- **Interactive Task Formats**:
  - **Timed Quizzes**: Multiple-choice assessments with countdown timers and instant auto-grading.
  - **Coding Challenges**: Problem statements with inputs, outputs, constraints, code editor, and solution submissions.
  - **Template / Project Uploads**: Project briefs with downloadable starter kits and repository/live URL deliverables.
- **Live Leaderboards & Podium**: Dynamic Top 3 podium, participant ranks, scores, and completion times.
- **Wallet & Payment Gateway**: Razorpay payment integration for wallet deposits and tournament entries with direct refunds and complete transaction ledgers.
- **Starter Welcome Bonus**: Automatic ₹100 credit allocated upon student registration.

---

## 🏗️ System Architecture & Tech Stack

```mermaid
graph TD
    Client[⚛️ React 19 Frontend - Vite + Tailwind + MUI] <-->|HTTP / Session Cookie| Server[🚀 Node.js + Express REST API]
    Server <-->|Mongoose ODM| DB[(🍃 MongoDB + MongoStore)]
    Server <-->|Payment Gateway| Razorpay[💳 Razorpay API]
    Server <-->|OAuth2 Identity| Google[🔑 Google OAuth API]
    Server <-->|Transactional Email| Brevo[📧 Brevo / Nodemailer]
```

### **Backend (`/server`)**
- **Runtime**: Node.js & Express.js
- **Database**: MongoDB with Mongoose ODM
- **Session Management**: `express-session` with `connect-mongo` (HTTP-only secure session cookies, single active session enforcement)
- **Security & Passwords**: `bcryptjs` hashing, CORS credentials validation, role-based access middleware (`superAdminOnly`, `adminOnly`, `protect`)
- **Payments**: Razorpay Node SDK (Order creation, signature verification, automated refunds, and prize payouts)
- **Authentication**: Email OTP verification (Brevo / Nodemailer) & Google OAuth2 integration (`google-auth-library`)

### **Frontend (`/client`)**
- **Framework**: React 19 (SPA with React Router 7)
- **Build Tool**: Vite 8 (Ultra-fast HMR and minified asset bundling)
- **UI & Styling**: Material-UI (MUI 9), Tailwind CSS 4, Lucide Icons, and Emotion
- **State & API**: Axios (Session-cookie enabled API client), Context API (`AuthContext`, `SnackbarContext`)

---

## 📂 Project Structure

```text
.
├── .env.example                   # Root environment variable template
├── .gitignore                     # Root ignore rules (.env, node_modules, dist)
├── README.md                      # Project documentation (this file)
├── package.json                   # Root scripts (build, start, dev, lint, test)
├── server/                        # Backend REST API
│   ├── .env.example               # Backend environment variable template
│   ├── .gitignore
│   ├── config/
│   │   ├── db.js                  # MongoDB database connection
│   │   └── security.js            # SESSION_SECRET validation & cookie options
│   ├── controllers/
│   │   ├── authController.js      # Email OTP, Google login, session auth
│   │   ├── contestController.js   # Contest CRUD, submissions, grading, leaderboard
│   │   ├── customerController.js  # Student directory & wallet adjustments
│   │   ├── paymentController.js   # Razorpay orders, refunds, prize payouts
│   │   └── superAdminController.js# Admin provisioning, access delegation & stats
│   ├── middleware/
│   │   ├── authMiddleware.js      # Session verification & role guards
│   │   ├── errorMiddleware.js     # Central JSON error handler & 404 handler
│   │   ├── rateLimitMiddleware.js # Tiered express-rate-limit policies
│   │   └── validateMiddleware.js  # Zod request & ObjectId validation middleware
│   ├── models/
│   │   ├── Contest.js             # Contests & tournament schema
│   │   ├── Enrollment.js          # Student tournament registration records
│   │   ├── Otp.js                 # 6-digit email OTP verification records
│   │   ├── Submission.js          # Task submissions, scores & durations
│   │   ├── Transaction.js         # Financial audit trail & Razorpay logs
│   │   └── User.js                # User accounts, wallets & admin permissions
│   ├── routes/
│   │   ├── authRoutes.js          # /api/auth endpoints
│   │   ├── contestRoutes.js       # /api/contests endpoints
│   │   ├── customerRoutes.js      # /api/customers endpoints
│   │   ├── paymentRoutes.js       # /api/payments endpoints
│   │   └── superAdminRoutes.js    # /api/super-admin endpoints
│   ├── tests/
│   │   ├── security.test.js       # Seed gating, SESSION_SECRET & cookie tests
│   │   └── validation.test.js     # Zod schemas, ObjectId, error & rate-limit tests
│   ├── utils/
│   │   ├── emailService.js        # Brevo transactional email delivery
│   │   ├── sessionHelper.js       # Single active session invalidator
│   │   └── seedUsers.js           # Development-only default accounts seed utility
│   ├── package.json
│   └── server.js                  # Express application entry point
│
└── client/                        # Frontend React Application
    ├── .env.example               # Frontend environment variable template
    ├── .gitignore
    ├── .oxlintrc.json             # oxlint configuration
    ├── src/
    │   ├── components/
    │   │   ├── admin/             # Host Admin navbar, sidebar, layout
    │   │   ├── auth/              # Login, OTP verification, Google auth dialogs
    │   │   ├── common/            # Customer management, snackbars
    │   │   ├── contests/          # Contest cards, grid, creation & detail management
    │   │   ├── landing/           # Public landing page sections & banners
    │   │   ├── student/           # Student arena, submission modals, podium
    │   │   └── superadmin/        # Super Admin tables, escrow card, access control
    │   ├── context/
    │   │   ├── AuthContext.jsx    # User session, login, logout, roles state
    │   │   └── SnackbarContext.jsx# Toast notification system
    │   ├── pages/
    │   │   ├── DashboardPage.jsx  # Student & Host Admin dashboard
    │   │   ├── LandingPage.jsx    # Public home & marketing page
    │   │   ├── LoginPage.jsx      # Authentication & login screen
    │   │   ├── RegisterPage.jsx   # Student signup & OTP verification
    │   │   ├── Student*.jsx       # Student arena, contests & transactions pages
    │   │   └── SuperAdmin*.jsx    # Super Admin management pages
    │   ├── services/
    │   │   └── api.js             # Axios API service definitions
    │   ├── App.jsx                # Route registry & ProtectedRoute guards
    │   └── main.jsx               # React DOM entry point
    ├── package.json
    └── vite.config.js
```

---

## 🚀 Getting Started & Local Setup

### 1. Prerequisites
- **Node.js**: `v18.0.0` or higher
- **MongoDB**: Local MongoDB instance running on `mongodb://127.0.0.1:27017` or a MongoDB Atlas URI

---

### 2. Backend Setup (`/server`)

1. Open a terminal and navigate to the `server` directory:
   ```bash
   cd server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Environment Variables:
   Copy `server/.env.example` to `server/.env` and replace placeholder values with your own secrets.
   In production (`NODE_ENV=production`), `SESSION_SECRET` is required and must be at least 32 characters long or the server will fail fast at startup.

4. Start the backend server:
   ```bash
   # Development mode with Nodemon
   npm run dev

   # Or standard production start
   npm start
   ```
   *The server will start on `http://localhost:5000` and automatically seed the default accounts.*

---

### 3. Frontend Setup (`/client`)

1. Open a second terminal and navigate to the `client` directory:
   ```bash
   cd client
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure optional Google OAuth in `client/.env`:
   ```env
   VITE_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
   ```

4. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The frontend client will open on `http://localhost:5173`.*

5. Build for production:
   ```bash
   npm run build
   ```

---

## 👥 Seeded Accounts (Development Only)

`server/utils/seedUsers.js` only runs when `NODE_ENV !== 'production'` or when `SEED_DEFAULT_USERS=true` is explicitly set, and logs a warning whenever it seeds default accounts. It is skipped automatically in production unless explicitly enabled.

Default seeded credentials are defined in `server/utils/seedUsers.js` for local development only and should never be used in production.

---

## 📡 API Endpoint Overview

### **Authentication (`/api/auth`)**
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/send-otp` | Send 6-digit registration OTP to student email | Public |
| `POST` | `/verify-otp-register` | Verify OTP and create student account | Public |
| `POST` | `/login` | Authenticate user & establish session | Public |
| `POST` | `/google` | Google OAuth2 authentication | Public |
| `GET` | `/me` | Get current logged-in user profile & permissions | Protected |
| `POST` | `/logout` | Destroy active session & clear cookie | Protected |

### **Super Admin & Access Delegation (`/api/super-admin`)**
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/dashboard-stats` | Comprehensive live platform analytics & escrow metrics | Super Admin |
| `GET` | `/admins` | Retrieve all Host Administrators with permissions | Super Admin |
| `POST` | `/admins` | Provision new Host Administrator | Super Admin |
| `PUT` | `/admins/:id/permissions` | Update granular permissions & delegated tournaments | Super Admin |
| `PATCH` | `/admins/:id/toggle-status`| Toggle admin status (Active / Suspended) | Super Admin |

### **Contests & Tournaments (`/api/contests`)**
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | List all published / managed contests | Public / Staff |
| `POST` | `/` | Create a new contest | Super Admin / Permitted Admin |
| `GET` | `/:id` | Get contest details, participants, and submissions | Protected |
| `PUT` | `/:id` | Update contest settings & questions | Super Admin |
| `PATCH` | `/:id/publish` | Toggle publish / draft status | Super Admin |
| `PATCH` | `/:id/assign-admin` | Delegate contest access to Host Admin(s) | Super Admin |
| `POST` | `/:id/start` | Start contest task & begin timer | Enrolled Student |
| `POST` | `/:id/submit` | Submit answers/code for grading | Enrolled Student |
| `GET` | `/:id/leaderboard` | Get Top 3 rankers and full leaderboard | Public / Enrolled |
| `POST` | `/:id/declare-winner` | Crown tournament winner & settle prize pool | Super Admin / Assigned Admin |
| `GET` | `/admin/stats` | Get scoped contest analytics for assigned tournaments | Host Admin / Super Admin |

### **Payments & Escrow (`/api/payments`)**
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/create-order` | Create Razorpay payment order | Enrolled Student |
| `POST` | `/verify-payment` | Verify Razorpay payment signature & credit wallet | Enrolled Student |
| `POST` | `/pay-with-wallet` | Pay contest entry fee using wallet balance | Enrolled Student |
| `POST` | `/refund-enrollment` | Issue direct refund for a student enrollment | Super Admin |
| `POST` | `/refund-contest/:id` | Issue automated refunds to all contest participants | Super Admin |
| `GET` | `/my-transactions` | Retrieve student transaction history | Enrolled Student |
| `GET` | `/admin/all-transactions`| Retrieve transaction audit logs | Super Admin / Permitted Admin |

---

## 🧪 Testing

Run the automated backend test suite (Node.js built-in test runner) and frontend checks from the repository root:

```bash
# Backend security & validation tests
npm test
# Equivalent: node --test server/tests/*.test.js

# Frontend lint (oxlint)
npm run lint
# Equivalent: npm --prefix client run lint

# Frontend production build
npm run build
```

**Latest recorded results:**
- **`npm test`**: 37 tests across 10 suites — **37 passed, 0 failed** (`server/tests/security.test.js` and `server/tests/validation.test.js`). Covers seed gating, `SESSION_SECRET` startup validation, session cookie options, Zod validation schemas for auth/contests/payments/customers/super-admin, ObjectId middleware, central error handling, and rate limiting.
- **`npm run lint`**: **0 errors, 2 warnings** across 72 files (`react(only-export-components)` Fast Refresh notices on `useSnackbar` in `client/src/context/SnackbarContext.jsx` and `useAuth` in `client/src/context/AuthContext.jsx`).
- **`npm run build`**: Vite production build completes cleanly (`client/dist`).

---

## 🔒 Security

- **Zero-Default-Trust RBAC**: Host Admins start with zero default access. Capabilities (Student Directory, Contest Creation, Winner Settlement, Financials) require explicit Super Admin delegation via `protect`, `adminOnly`, and `superAdminOnly` middleware.
- **Sessions & Cookies (`server/config/security.js`)**:
  - `express-session` with `connect-mongo` and single-active-session invalidation (`activeSessionId`) so a new login revokes prior sessions.
  - Cookies set `httpOnly: true`; in production (`NODE_ENV=production`) they enforce `secure: true` and `sameSite: 'none'`, and in development `secure: false` and `sameSite: 'lax'`.
  - Server fails fast at startup if `SESSION_SECRET` is missing or shorter than 32 characters when `NODE_ENV=production`.
- **Request Validation & Error Handling (`server/middleware/validateMiddleware.js`, `errorMiddleware.js`)**:
  - Zod schemas validate auth, contest, payment, customer, and super-admin payloads, and `validateObjectId` guards `:id` route parameters.
  - Consistent `{ error, details }` JSON error responses using `400` (bad input / cast / validation), `404` (missing resource), `409` (duplicate key), and `503` (offline database).
  - Central error handler hides internal messages and stack traces in production.
- **Rate Limiting (`server/middleware/rateLimitMiddleware.js`)**:
  - Tiered `express-rate-limit` policies returning `429 { error, details }`: **100 req / 15 min** on general API routes, **10 req / 15 min** on login, and **5 req / 15 min** on `/api/auth/send-otp`.
- **Security Headers**: `helmet` is enabled on the Express server.
- **Safe Seeding & Environment Files**: `seedUsers.js` only runs outside production (or with `SEED_DEFAULT_USERS=true`), and `.env` / `.env.*` files are gitignored while `.env.example` templates are committed at the root, `server/`, and `client/`.

---

## 📸 Screenshots & Demonstration

- **Repository:** https://github.com/ramyaanala/project1
- **Live Demo:** https://ais-pre-mpksl7cwbks5nmhtl7wybi-1035934776698.asia-east1.run.app

| View | Screenshot |
| :--- | :--- |
| Landing Page | `./docs/screenshots/landing.png` |
| Student Dashboard & Contest Arena | `./docs/screenshots/student-arena.png` |
| Host Admin / Super Admin Portal | `./docs/screenshots/admin-portal.png` |

---

## 🤖 AI Development Experience (`Code0` VS Code Extension)

During development, the **Code0** (`frigga.code0`) VS Code extension was used as an AI coding assistant across **5 development activities**. Below are the prompts used, how Code0 assists in each area, and verification notes:

### 1. Application Understanding — Auth, Sessions & RBAC Flow
- **Focus Area:** Session security and role-based access control (`server/server.js`, `server/middleware/authMiddleware.js`, `server/controllers/authController.js`, `client/src/context/AuthContext.jsx`).
- **Prompt Used:**
  > Explain the authentication, single-active-session enforcement, and role-based access control flow across `server/server.js`, `server/middleware/authMiddleware.js`, `server/controllers/authController.js`, and `client/src/context/AuthContext.jsx`. Highlight any edge cases where a revoked session or suspended admin could still access a route, and suggest improvements.
- **How Code0 Assisted:** Mapped the end-to-end cookie-based session lifecycle (`express-session` + `connect-mongo`), single active session invalidation (`activeSessionId`), and route guards (`protect`, `adminOnly`, `superAdminOnly`).
- **Independent Verification & Outcome:** *(Update after verifying in your environment: e.g., traced `protect` middleware behavior, tested multi-browser login `401 sessionRevoked` response, and documented any edge-case findings.)*

### 2. Debugging & Refactoring — React Hooks & Lint Warnings
- **Focus Area:** Frontend hook correctness and code cleanup (`client/src/pages/StudentContestArenaPage.jsx`, `client/src/pages/SuperAdminContestSubmissionsPage.jsx`, `client/src/context/AuthContext.jsx`).
- **Prompt Used:**
  > Inspect the `oxlint` warnings in `client/src/pages/StudentContestArenaPage.jsx`, `client/src/pages/SuperAdminContestSubmissionsPage.jsx`, and `client/src/context/AuthContext.jsx` (specifically `react-hooks/exhaustive-deps`, `react/set-state-in-effect`, and unused imports). Refactor the `useEffect` hooks and clean up unused imports without breaking the contest countdown timer or auto-submit behavior.
- **How Code0 Assisted:** Identified `useEffect` dependency mismatches, `set-state-in-effect` warnings, and unused imports flagged by `oxlint` while preserving countdown timer and auto-submit behavior.
- **Independent Verification & Outcome:** *(Update after applying Code0's refactor: re-run `npm run lint` and `npm run build` in `client/` and confirm timer auto-submit in the browser.)*

### 3. API & Database Validation Hardening
- **Focus Area:** Input validation and Mongoose error handling (`server/controllers/contestController.js`, `server/models/User.js`).
- **Prompt Used:**
  > Review `server/controllers/contestController.js` and `server/models/User.js` for request validation, Mongoose error handling, and edge cases (such as invalid MongoDB ObjectIds, missing required fields, or duplicate submissions). Add clean validation helpers and consistent HTTP `400`/`404`/`409` JSON error responses without duplicating logic.
- **How Code0 Assisted:** Reviewed controller request handling and Mongoose schema constraints to standardize `400`/`404`/`409` error responses and guard against malformed IDs and duplicate actions.
- **Independent Verification & Outcome:** *(Update after applying Code0's changes: test invalid payloads/ObjectIds against `/api/contests/:id` and `/api/auth/verify-otp-register` and inspect MongoDB records.)*

### 4. Component Development — Loading, Empty & Error-Retry States
- **Focus Area:** Student UI resilience (`client/src/components/student/StudentAllContests.jsx`, `client/src/components/ProtectedRoute.jsx`).
- **Prompt Used:**
  > In `client/src/components/student/StudentAllContests.jsx` and `client/src/components/ProtectedRoute.jsx`, improve the loading, empty-state, and error-retry UI using existing Material UI and Tailwind CSS patterns, and remove unused declarations (`Chip` in `StudentAllContests.jsx` and `user` in `ProtectedRoute.jsx`).
- **How Code0 Assisted:** Guided component UI enhancements using existing MUI and Tailwind patterns alongside removing unused declarations.
- **Independent Verification & Outcome:** *(Update after applying Code0's changes: verify loading, empty, and retry states in `npm run dev` and confirm `oxlint` warnings are resolved for these files.)*

### 5. Testing & Debugging — Backend API & Database Workflow Tests
- **Focus Area:** Automated API verification (`server/package.json`, `/api/health`, `/api/auth`, `/api/contests/:id/leaderboard`).
- **Prompt Used:**
  > Add an automated API test suite for the backend in `server/` (for example using Node's built-in `node:test` runner or Jest/Supertest) that tests `/api/health`, student registration/login validation in `/api/auth`, protected-route `401` enforcement, and contest leaderboard responses from `/api/contests/:id/leaderboard`. Include a `test` script in `server/package.json`.
- **How Code0 Assisted:** Designed automated test cases for health checks, auth validation, session protection, and leaderboard endpoints.
- **Independent Verification & Outcome:** *(Update after adding and running `npm test` in `server/`: record test pass counts and mocked/live MongoDB details.)*

---

## ⚠️ Known Limitations

- **External API Credentials Required:** Email OTP registration requires a valid `BREVO_API_KEY` and verified `BREVO_SENDER_EMAIL` in `server/.env`. Google Sign-In requires `GOOGLE_CLIENT_ID` (`server/.env`) and `VITE_GOOGLE_CLIENT_ID` (`client/.env`), and live payments require Razorpay API keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).
- **Database Dependency:** A running MongoDB instance (`MONGO_URI`) is required for authentication, session storage (`connect-mongo`), contests, and transaction ledgers.
- **Frontend & End-to-End Tests:** Automated unit tests currently cover backend security, validation, error handling, and rate limiting (`npm test`, 37 passing tests). There are no automated frontend component tests or full-stack end-to-end tests configured yet.
- **Remaining Frontend Lint Warnings:** `oxlint` passes with `0` errors (`npm run lint`), with `2` remaining `react(only-export-components)` Fast Refresh warnings (`useSnackbar` in `client/src/context/SnackbarContext.jsx` and `useAuth` in `client/src/context/AuthContext.jsx`).
- **Port Configuration:** When running the Vite dev server separately (`client/vite.config.js`), its proxy expects the backend on `http://localhost:5000`; when running the full app from the root (`npm start` / `npm run dev`), Express serves the built `client/dist` directly.

---

## 📄 License
This project is proprietary and intended for internal skill assessment and competition hosting.
