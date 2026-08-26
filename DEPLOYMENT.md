# SAHAYA Production Deployment Guide

This guide walks through deploying the SAHAYA Life Navigator to production with a managed PostgreSQL database, secure session authentication, Google OAuth, and server-side AI integration.

---

## 1. Architecture Overview

```
User (Browser)
   ↓ (HTTPS)
Production Domain (e.g., https://sahaya.app)
   ↓
Next.js 14 App Router (Serverless / Container Runtime)
   ↓
Server-Side Session Auth (`sahaya_session` HTTP-only cookie)
 ├── Email/Password (Bcrypt 12 rounds)
 └── Google OAuth 2.0 (OpenID Connect)
   ↓
Prisma ORM (v5.22.0)
   ↓ (SSL Connection)
Managed PostgreSQL Database (Neon / AWS RDS / Supabase)

Server-Side AI Service:
Next.js Route Handlers (/api/conversation, /api/signals)
   ↓ (Server-side API Key)
Groq AI / Google Gemini
```

---

## 2. Production Environment Variables

Configure the following environment variables in your hosting provider's dashboard (e.g. Vercel, Railway, Google Cloud Run, Render):

| Variable Name | Required | Description | Example Format |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | **Yes** | Pooled PostgreSQL connection string | `postgresql://user:password@host:5432/dbname?sslmode=require` |
| `DIRECT_URL` | **Yes** | Direct connection string for Prisma DDL / migrations | `postgresql://user:password@host:5432/dbname?sslmode=require` |
| `AUTH_SECRET` | **Yes** | 32+ character random string for JWT signing | Generate via `openssl rand -base64 32` |
| `GROQ_API_KEY` | **Yes** | Groq API Key for conversation processing | `gsk_...` |
| `GROQ_MODEL` | No | Groq LLM model (default: `llama-3.3-70b-versatile`) | `llama-3.3-70b-versatile` |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Web Client ID | `...apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth 2.0 Web Client Secret | `GOCSPX-...` |
| `NEXT_PUBLIC_APP_URL` | **Yes** | Canonical production base URL | `https://your-domain.com` |
| `NODE_ENV` | **Yes** | Runtime environment | `production` |

---

## 3. Step-by-Step Deployment Instructions

### Step 1: Push Repository to GitHub
Ensure all changes are committed and pushed to your GitHub repository:
```bash
git add .
git commit -m "Prepare production deployment"
git push origin main
```

### Step 2: Create a Managed PostgreSQL Database
1. Provision a serverless PostgreSQL database (recommended: [Neon](https://neon.tech), [AWS RDS](https://aws.amazon.com/rds/), or [Supabase](https://supabase.com)).
2. Copy both the **Pooled connection string** (`DATABASE_URL`) and the **Direct connection string** (`DIRECT_URL`).

### Step 3: Connect to Hosting Platform (e.g., Vercel / Railway / Cloud Run)
- **Vercel**: Import the GitHub repository.
- **Build Command**: `npm run build`
- **Install Command**: `npm install` (triggers `postinstall: prisma generate` automatically)
- **Framework Preset**: `Next.js`

### Step 4: Configure Production Environment Variables
In the hosting project settings, add all required variables listed in Section 2 above.

### Step 5: Run Production Database Migration
Apply the database schema and migrations to your production PostgreSQL instance:
```bash
# Option A: Deploy migrations using Prisma CLI
npx prisma migrate deploy

# Option B: Push schema directly
npx prisma db push
```

### Step 6: Deploy & Retrieve Production Domain
Trigger deployment. Once live, note your assigned production URL (e.g. `https://sahaya.vercel.app` or your custom domain `https://sahaya.app`).

### Step 7: Configure Google Cloud OAuth Callback
1. Go to [Google Cloud Console Credentials](https://console.cloud.google.com/apis/credentials).
2. Open your OAuth 2.0 Web Client.
3. Under **Authorized redirect URIs**, add:
   ```
   https://YOUR_DOMAIN/api/auth/callback/google
   ```
4. Under **Authorized JavaScript origins**, add:
   ```
   https://YOUR_DOMAIN
   ```
5. Save changes.

---

## 4. Post-Deployment Verification Checklist

- [ ] **Email/Password Registration**: Create a new account at `/login?tab=register`.
- [ ] **Onboarding Flow**: Complete preferred name, select 3 baseline activities with importance ratings, and accept consent.
- [ ] **Today Dashboard**: Verify tracked baseline activities display correctly on `/today`.
- [ ] **Guided Conversation**: Start a check-in reflection at `/conversation` and complete turns.
- [ ] **Life Change Insights**: Verify `/insights` accurately displays reported difficulties, connected activities, and deterministic impact score without diagnostic labels.
- [ ] **Timeline**: Verify chronological events render on `/timeline`.
- [ ] **Action Navigator**: Save and update action items on `/actions`.
- [ ] **Google Sign-In**: Click "Continue with Google" on `/login` and verify seamless authentication.
- [ ] **Sign Out & Session Protection**: Sign out on `/profile` and verify protected routes redirect to `/login`.
