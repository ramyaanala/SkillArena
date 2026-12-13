# Security Cleanup Plan

Harden startup configuration, default-user seeding, environment templates, `.gitignore` rules, and session cookie posture—plus add automated tests for seeding and `SESSION_SECRET` enforcement.

## User Review & Critical Decisions

> [!IMPORTANT]
> Please review these items before I apply changes:

- **Hardcoded Razorpay test keys discovered**: Current source files contain fallback Razorpay test credentials in the payment controller. Clicking **Proceed** will replace them with `process.env` reads only (returning a safe error when unconfigured in production) rather than leaving hardcoded fallbacks in code. *(Let me know if you prefer keeping test-mode fallbacks locally.)*
- **Git history availability**: This workspace does not include a `.git` directory, so prior commit history cannot be inspected here. Below is the complete list of secrets/credentials found in the current source tree—if this repo is also hosted on GitHub, rotate any exposed keys (especially `RAZORPAY_KEY_SECRET`).

---

## 1. Current Audit Findings

- **Default user seeding**: Runs unconditionally whenever MongoDB connects, creating three default accounts (`superadmin@contest.com`, `admin@contest.com`, `student@contest.com`) with password `password123`.
- **Session secret**: Falls back to a hardcoded string (`competition_portal_secret_session_key`) in every environment, including production.
- **Environment templates**: Only a root `.env.example` exists; `server/.env.example` and `client/.env.example` are missing.
- **`.gitignore` coverage**: Both `server/.gitignore` and `client/.gitignore` ignore `.env`, but neither ignores `.env.*` variants (like `.env.local` or `.env.production`), and there is no root `.gitignore`.
- **Hardcoded secrets/credentials in current source**:
  - Razorpay fallback `key_id` and `key_secret` literals in the payment controller.
  - Hardcoded fallback `SESSION_SECRET` in the server entry point.
  - Default plaintext password `password123` in the seed helper (only for dev seeding).
- **Session cookies**: Already configured with `httpOnly: true`, `secure: NODE_ENV === 'production'`, `sameSite: NODE_ENV === 'production' ? 'none' : 'lax'`, `maxAge: 7 days`, and `trust proxy: 1`. One minor note: adding `partitioned: true` isn't needed unless targeting third-party iframe cookies specifically, and standard Express cookie flags match the requested behavior.

---

## 2. Planned Changes

### Architecture & Startup Flow

```
Server Startup
   │
   ├─► validateSessionSecret(env)
   │      • NODE_ENV === 'production' & missing/<32 chars → throw & exit(1)
   │      • Non-production & missing → generate ephemeral 32-byte random secret
   │
   ├─► Session Middleware
   │      • httpOnly: true
   │      • secure: isProduction
   │      • sameSite: isProduction ? 'none' : 'lax'
   │      • maxAge: 7 days (trust proxy enabled)
   │
   └─► DB Connected
          │
          ▼
     shouldSeedDefaultUsers(env)
       • true if NODE_ENV !== 'production' OR SEED_DEFAULT_USERS === 'true'
       • Logs explicit warning before seeding default accounts
       • Skips silently in production otherwise
```

1. **Conditional seeding with warning**: Extract `shouldSeedDefaultUsers(env)` into the seed helper and call `seedDefaultUsers()` only when `NODE_ENV !== 'production'` or `SEED_DEFAULT_USERS === 'true'`, logging a clear warning message whenever it runs.
2. **Fail-fast `SESSION_SECRET` check**: Add a small shared config helper invoked at server startup before Express listens. In `NODE_ENV=production`, missing or `<32`-character secrets fail fast with a non-zero exit. In development, fall back to an in-memory random 32-byte hex secret rather than a guessable literal.
3. **Environment templates**: Create `server/.env.example` (including `PORT`, `NODE_ENV`, `MONGO_URI`, `SESSION_SECRET`, `SEED_DEFAULT_USERS`, `GOOGLE_CLIENT_ID`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and Brevo variables) and `client/.env.example` (`VITE_GOOGLE_CLIENT_ID`) using placeholders only.
4. **`.gitignore` hardening**: Add a root `.gitignore` and extend `server/.gitignore` and `client/.gitignore` to ignore `.env`, `.env.*`, and keep `!.env.example`.
5. **Cookie verification**: Keep `httpOnly: true`, `secure: isProduction`, and `sameSite: isProduction ? 'none' : 'lax'` verified cleanly via a helper exported for inspection/consistency.
6. **Hardcoded Razorpay fallback cleanup**: Read `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` solely from `process.env` (no hardcoded credential literals in source).

---

## 3. Automated Tests

Add a dedicated test file using Node 22 built-in `node:test` covering:
- **Seeding gate (Item 1)**:
  - Runs in `development` and `test`.
  - Skipped in `production` by default.
  - Skipped in `production` when `SEED_DEFAULT_USERS=false`.
  - Runs in `production` when `SEED_DEFAULT_USERS=true`.
  - Emits a warning log when invoked.
- **`SESSION_SECRET` startup check (Item 2)**:
  - Throws in `production` when missing.
  - Throws in `production` when shorter than 32 characters.
  - Passes in `production` when at least 32 characters.
  - Generates a non-empty random secret (>= 32 chars) in non-production when unset.
  - Preserves an explicit secret in non-production.

After implementation, run `npm test`, `compile_applet`, and `lint_applet`.
