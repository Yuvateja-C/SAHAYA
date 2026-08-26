# SAHAYA (सहाय) — Life Change Navigator

> **Voice-first support for independent living in older adults.**

SAHAYA is an AI-powered, non-diagnostic life change navigator designed specifically for independently living older adults. It helps individuals articulate, understand, and navigate shifts in everyday routines (*"I used to do this. Now I don't."*), mapping barriers to practical support pathways that preserve autonomy and connection.

---

## Core Features

- **Meaningful Everyday Baseline (`/onboarding`, `/today`)**: Track valued routines, baseline importance, frequency, and ease.
- **Calm, Guided Check-ins (`/conversation`)**: Empathetic, voice-first and text check-in conversations pacing 1 question at a time.
- **Structured Life Change Signals**: Extracts reported activities, difficulty descriptions, connected routines, and barrier categories into PostgreSQL without diagnostic labeling.
- **Explainable Life Change Map (`/insights`)**: Deterministic impact calculation (LOW, MODERATE, HIGH) detailing how difficulties touch independence, social connection, and routine.
- **Personal Longitudinal Journey (`/timeline`)**: Chronological timeline separating reported facts from system observations across 7-day, 30-day, and all-time windows.
- **Action & Support Navigator (`/actions`)**: Deterministic, non-clinical next steps spanning accessibility, environment, routine adaptation, social support, and professional discussion suggestions.

---

## Safety & Non-Diagnostic Boundary

SAHAYA strictly adheres to non-diagnostic safety principles:
- **No Clinical Diagnoses**: Zero disease labeling, clinical classifications, or medication prescribing.
- **Transparent Attribution**: Consistently distinguishes *"What you reported"* from *"What SAHAYA noticed"*.
- **Gentle Professional Support**: Formulates healthcare interactions respectfully (*"You may want to consider discussing this with an appropriate qualified professional"*).
- **Explicit Safety Notices**: Embedded on all insights and action navigator pages.

---

## Technology Stack

- **Framework**: [Next.js 14](https://nextjs.org/) (App Router, Server Actions, Route Handlers)
- **Language**: [TypeScript](https://www.typescriptlang.org/) (Strict Mode)
- **Database & ORM**: PostgreSQL with [Prisma ORM](https://www.prisma.io/)
- **Authentication**: Server-side session JWTs via `jose` stored in secure HTTP-only cookies with `bcryptjs` password hashing
- **Styling**: Tailwind CSS with custom warm, accessible color tokens and senior-friendly typography
- **AI Integration**: Server-side [Groq](https://groq.com/) SDK (`llama-3.3-70b-versatile`) with strict JSON schema validation via [Zod](https://zod.dev/)

---

## Local Development & Setup

### 1. Prerequisites
- Node.js (v18.17+ or v20+)
- PostgreSQL database (or managed instance such as Neon)

### 2. Installation
```bash
git clone <repository-url>
cd SAHAYA
npm install
```

### 3. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Configure the following variables in `.env`:
```env
# PostgreSQL Database Connection Strings
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"

# Authentication Session Secret (min 32 characters)
AUTH_SECRET="your-secure-random-auth-secret-key-at-least-32-characters"

# Groq AI API Key (Server-Side Only)
GROQ_API_KEY="gsk_your_groq_api_key_here"
GROQ_MODEL="llama-3.3-70b-versatile"

# Application Settings
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NODE_ENV="development"
```

### 4. Database Setup
Generate Prisma client and push schema:
```bash
npx prisma generate
npx prisma db push
```

### 5. Running the Application
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Verification & Test Suites

Run the automated deterministic test suites:

```bash
# Run Action Engine Tests (10/10)
npm run test:actions

# Run Longitudinal Timeline Engine Tests (12/12)
npm run test:longitudinal

# Run Impact Engine Tests (12/12)
npm run test:impact

# Run Real Database Integration Test
npm run test:db

# Run TypeScript & Lint Checks
npm run type-check
npm run lint

# Production Build
npm run build
```

---

## License

Private & Confidential — SAHAYA Life Navigator.
# SAHAYA
