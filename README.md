# 🏆 SkillArena — Student Task & Competition Platform

SkillArena is a full-stack MERN application for hosting timed quizzes, coding challenges and project-submission tournaments. Students enter contests with a wallet, compete on live leaderboards and win prizes. Host Admins manage only the contests a Super Admin delegates to them.

**Problem it solves:** student competitions are usually run over spreadsheets, forms and manual payments. SkillArena puts registration, entry fees, grading, leaderboards, refunds and prize payouts in one role-controlled portal.

- **Repository:** https://github.com/ramyaanala/SkillArena
- **Live demo / walkthrough video:** `<ADD LINK>`

---

## 🌟 Features

### 👑 Super Admin (`/super-admin`)
- Live analytics: platform earnings, prize escrow, refunds and net margin
- Access Control hub: delegate Student Directory, Contest Management, Transaction Audit, Contest Creation and Prize Settlement to Host Admins
- Contest lifecycle: create, edit, publish or draft Quiz, Coding and Template contests
- Provision Host Admins and toggle Active / Suspended
- One-click batch refunds and winner prize settlement
- Live transaction audit feed

### 🛡️ Host Admin (`/dashboard`, role `admin`)
- **Zero-default-trust:** no access until the Super Admin delegates tournaments or modules
- Inspect submissions, grade answers and declare winners for delegated contests only
- Analytics scoped to assigned tournaments

### 🎓 Student (`/dashboard`, role `customer`)
- Browse upcoming and active contests with entry fee, prize pool and start time
- Timed quizzes with auto-grading, coding challenges, and project/template uploads
- Live leaderboard with Top 3 podium
- Wallet with Razorpay top-ups, wallet-based entry and a full transaction ledger
- ₹100 welcome bonus on registration

---

## 🛠️ Technologies Used

| Layer | Stack |
|---|---|
| Frontend | React 19, React Router 7, Vite, MUI 9, Tailwind CSS 4, Axios, Context API |
| Backend | Node.js, Express.js, express-session + connect-mongo, bcryptjs |
| Database | MongoDB with Mongoose |
| Integrations | Razorpay (payments), Google OAuth2, Brevo/Nodemailer (OTP email) |
| Testing | Jest, Supertest, mongodb-memory-server |
| Tooling | oxlint, Nodemon, **Code0 (VS Code extension)** |

---

## 🏗️ Architecture

```mermaid
graph TD
    Client[React 19 Frontend: Vite + Tailwind + MUI] <-->|HTTP + session cookie| Server[Node.js + Express REST API]
    Server <-->|Mongoose| DB[(MongoDB + connect-mongo sessions)]
    Server <-->|Payments| Razorpay[Razorpay API]
    Server <-->|OAuth2| Google[Google OAuth]
    Server <-->|Email| Brevo[Brevo / Nodemailer]
```

```
SkillArena/
├── README.md
├── server/
│   ├── config/db.js
│   ├── controllers/      auth, contest, customer, payment, superAdmin
│   ├── middleware/       authMiddleware.js (protect, adminOnly, superAdminOnly), errorHandler.js
│   ├── models/           Contest, Enrollment, Otp, Submission, Transaction, User
│   ├── routes/
│   ├── utils/            emailService, sessionHelper, seedUsers, validators
│   ├── tests/            Jest + Supertest API tests
│   ├── .env.example
│   └── server.js
└── client/
    └── src/
        ├── components/   admin, auth, common, contests, landing, student, superadmin
        ├── context/      AuthContext, SnackbarContext
        ├── pages/
        ├── services/api.js
        ├── App.jsx       routes + ProtectedRoute guards
        └── main.jsx
```

---

## 🚀 Setup & Installation

**Prerequisites:** Node.js 18+, and MongoDB running locally (`mongodb://127.0.0.1:27017`) or an Atlas URI.

### 1. Backend

```bash
cd server
npm install
cp .env.example .env     # then edit values
npm run dev              # http://localhost:5000, seeds default accounts
```

`server/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb+srv://ramyaanala62_db_user:YOW1HtqkCghsiGpP@ramyaanala.905na8j.mongodb.net/
SESSION_SECRET=change_me_to_a_long_random_string
NODE_ENV=development

# Set true to run WITHOUT Razorpay/Brevo/Google keys (see "Demo Mode")
DEMO_MODE=true

# Only needed when DEMO_MODE=false
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
BREVO_API_KEY=
BREVO_SENDER_EMAIL=
BREVO_SENDER_NAME=SkillArena Portal
GOOGLE_CLIENT_ID=
```

### 2. Frontend

```bash
cd client
npm install
npm run dev              # http://localhost:5173
```

Optional `client/.env`: `VITE_GOOGLE_CLIENT_ID=...`

### 3. Run tests and lint

```bash
cd server && npm test
cd client && npm run lint
```

### 🎭 Demo Mode

With `DEMO_MODE=true`, reviewers can run everything with no third-party keys:
- Registration OTPs are **printed to the server console** instead of emailed
- Razorpay order creation and verification are **simulated** and credit the wallet
- With `DEMO_MODE=false` the real Brevo, Razorpay and Google integrations are used unchanged

### 👥 Seeded demo accounts (development only)

| Role | Email | Password |
|---|---|---|
| Super Admin | `superadmin@contest.com` | `password123` |
| Host Admin | `admin@contest.com` | `password123` |
| Student | `student@contest.com` | `password123` |

> These exist for local demos only. Change or remove them before any real deployment.

---

## 📡 API Overview

**Auth `/api/auth`:** `POST /send-otp`, `POST /verify-otp-register`, `POST /login`, `POST /google`, `GET /me`, `POST /logout`

**Super Admin `/api/super-admin`:** `GET /dashboard-stats`, `GET|POST /admins`, `PUT /admins/:id/permissions`, `PATCH /admins/:id/toggle-status`

**Contests `/api/contests`:** `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `PATCH /:id/publish`, `PATCH /:id/assign-admin`, `POST /:id/start`, `POST /:id/submit`, `GET /:id/leaderboard`, `POST /:id/declare-winner`, `GET /admin/stats`

**Payments `/api/payments`:** `POST /create-order`, `POST /verify-payment`, `POST /pay-with-wallet`, `POST /refund-enrollment`, `POST /refund-contest/:id`, `GET /my-transactions`, `GET /admin/all-transactions`

All errors return JSON in the form `{ "success": false, "message": "..." }` with 400 (validation), 401/403 (auth), 404 (not found) or 409 (conflict).

---

## 🔒 Security

- Zero-default-trust RBAC: every Host Admin capability needs explicit Super Admin delegation
- Single active session per user (a new login revokes the old session)
- HTTP-only, `sameSite` session cookies; bcrypt password hashing
- Host Admins cannot edit contest financials, questions or configuration

---

## 📸 Screenshots

| View | Screenshot |
|---|---|
| Landing page | `![Landing](./docs/screenshots/landing.png)` |
| Student contest arena | `![Arena](./docs/screenshots/student-arena.png)` |
| Admin portal | `![Admin](./docs/screenshots/admin-portal.png)` |

---

## 🤖 AI Development Experience: Code0

I used the **Code0** VS Code extension (`frigga.code0`) as an AI pair-programmer on five specific parts of the project. In each case Code0 did the first pass (explaining, drafting or refactoring), and I reviewed every diff, ran the code myself and kept only what I could explain and verify.

### 1. Understanding the auth, session and RBAC flow
- **Prompt:** *"Trace the full flow of login, session creation, single-active-session enforcement and the `protect`, `adminOnly` and `superAdminOnly` middleware across `server/server.js`, `authMiddleware.js`, `authController.js` and `client/src/context/AuthContext.jsx`. Explain it step by step, then list edge cases where a suspended admin, revoked session or a Host Admin without delegation could still reach a route."*
- **How Code0 helped:** It gave me a step-by-step map of how a session is created, stored in MongoDB and invalidated, and where each role guard runs. It pointed out places to double-check, such as what happens to a suspended admin's existing session.
- **What I verified myself:** `<e.g. logged in from two browsers and confirmed the first gets 401 sessionRevoked; suspended an admin and confirmed access is blocked; tried a Host Admin with no delegation on contest routes>`
- **Outcome:** `<e.g. found N edge cases, fixed N, documented the rest>`

### 2. API and database validation hardening
- **Prompt:** *"Review `contestController.js`, `paymentController.js` and `models/User.js` for invalid ObjectIds, missing fields, negative amounts and duplicate enrollments/submissions. Add a shared validation helper and a central error-handling middleware so errors are consistent JSON with 400/404/409 codes."*
- **How Code0 helped:** It drafted the validator helpers and the central `errorHandler` middleware and replaced repeated try/catch response code, which kept the controllers shorter and the error format consistent.
- **What I verified myself:** `<e.g. sent malformed IDs, empty bodies, negative amounts and a duplicate submission with Postman; checked the status codes and that MongoDB had no bad records>`
- **Outcome:** `<e.g. all invalid inputs now return 400/404/409 JSON; no unhandled promise rejections>`

### 3. Automated API tests
- **Prompt:** *"Add a Jest + Supertest suite in `server/` using `mongodb-memory-server`. Cover `/api/health`, login validation, a protected route returning 401 without a session, and the contest leaderboard including an invalid ObjectId. Add a `test` script."*
- **How Code0 helped:** It set up the test configuration and in-memory database and drafted the test cases, saving the boilerplate time so I could focus on which behaviors mattered.
- **What I verified myself:** `<e.g. ran npm test; confirmed tests fail when I deliberately break a route; reviewed that no test touches my real database>`
- **Outcome:** `<N passing / N total tests>`. Any bug found: `<describe or "none">`.

### 4. Frontend cleanup and resilience
- **Prompt:** *"Fix the oxlint warnings (unused imports/variables, `react-hooks/exhaustive-deps`, `set-state-in-effect`) in the student arena, submissions page, `AuthContext.jsx`, `StudentAllContests.jsx` and `ProtectedRoute.jsx` without breaking the countdown timer or auto-submit. Add loading, empty and error-with-retry states to `StudentAllContests.jsx` using the existing MUI/Tailwind patterns."*
- **How Code0 helped:** It identified which `useEffect` dependencies were wrong, proposed safe refactors and generated the loading, empty and retry UI in the project's existing style.
- **What I verified myself:** `<e.g. npm run lint warnings went from 136 to N; npm run build passes; started a quiz, let the timer expire, and confirmed auto-submit still fires; stopped the backend and confirmed the retry state appears>`
- **Outcome:** `<warnings before → after; UI states working>`

### 5. Demo mode for easy review
- **Prompt:** *"Add a `DEMO_MODE` option so the app runs without Brevo, Razorpay or Google keys: log OTPs to the console and simulate Razorpay order and verification. Leave the real integrations unchanged when it's off. Update the README and add `server/.env.example`."*
- **How Code0 helped:** It added the branching in the email and payment services and drafted `.env.example`, so a reviewer can run the whole flow without credentials.
- **What I verified myself:** `<e.g. registered a new student using the OTP from the console; topped up the wallet and entered a contest in demo mode; confirmed real mode still calls Razorpay/Brevo when DEMO_MODE=false>`
- **Outcome:** `<e.g. a fresh clone runs end to end with only MongoDB>`

### Reflection
Code0 was most useful for **explaining unfamiliar flows, generating boilerplate (tests, validators, UI states) and refactoring**. It was less reliable on **project-specific business rules** (wallet, escrow and refund logic), so I reviewed and tested those paths by hand. `<Add one concrete example where Code0 got something wrong and you fixed it.>`

---

## ⚠️ Known Limitations

- Real payments, OTP email and Google sign-in need valid third-party credentials (use `DEMO_MODE=true` to avoid this).
- A running MongoDB instance is required (sessions, contests and transactions).
- Test coverage focuses on core API paths (auth, protected routes, leaderboard); payment and refund edge cases `<are / are not>` covered yet.
- Coding challenges `<are graded manually by admins / describe how>`.
- Lint: `<N>` non-blocking warnings remain.
- The Vite proxy expects the API on port 5000; change both `PORT` and `vite.config.js` if that port is in use.

---

## 📄 License

Built as a technical assessment project. `<Choose a license, e.g. MIT, or state "All rights reserved".>`
