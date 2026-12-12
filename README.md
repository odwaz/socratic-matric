# SocraticMatric — EFAL-Fair Grade 12 CAPS Socratic Mastery Coach

**Category:** `#social-good`  
**Built for:** AWS Builder Center *Amplify Your Ideas* Hackathon (Dec 2026 – Jan 2027)  
**Live Preview:** https://preview-uxvt--socratic-matric.amplify.app

SocraticMatric is a free, dialog-driven Grade 12 South African CAPS / NSC learning platform for **Mathematics** and **Physical Sciences**. Designed for underserved public-school learners—especially **English First Additional Language (EFAL)** students without access to private tutors—it pairs open-ended Socratic reasoning, KaTeX textbook math, timed NSC exam drills, a **rotating 3-model Amazon Bedrock consensus panel**, a **Teacher Class Pulse & Authoring Studio**, and a **District Admin 3-Model Calibration Lab**.

---

## Core Capabilities (3 Roles, 1-Click Live Demo)

### 1. Learner Workspace (`Thabo Mokoena` · Grade 12 EFAL)
- **Socratic Study Studio:** 6 Grade 12 CAPS topics & 12 Bloom-aligned objectives with progressive prerequisite gating (plus an optional *All Open* explorer toggle), KaTeX math/chemistry rendering, Web Speech *Read Aloud* accessibility, and optional handwritten working photo attachment.
- **Rotating 3-Model Bedrock Consensus Grading:** Every submission deterministically rotates **Amazon Nova 2 Lite**, **Mistral Pixtral Large 25.02**, and **Amazon Nova Pro** across **Marker → EFAL Bias Reviewer → Finaliser** seats so no single model holds permanent authority.
- **Interactive Socratic Study Coach:** Follow-up coaching chat under each graded attempt that gives guided conceptual hints without spoiling exam answers.
- **Timed NSC Quick Quizzes:** 5-minute shuffled exam drills (`Mixed`, `Mathematics`, `Physical Sciences`) with KaTeX memorandum explanations, Common Matric Trap callouts, and PostgreSQL 17 persistence.
- **Progress Trend & History:** Chronological SVG mastery curve against the 80% exam-ready threshold plus full attempt and quiz history.

### 2. Teacher Workspace (`Ms. Nomsa Dlamini` · Khayelitsha Secondary)
- **Class Pulse & Misconceptions:** Real-time recurring CAPS misconception ranking, priority learner check-in alerts, and full 12-objective cohort mastery overview.
- **5-Minute Chalkboard Mini-Lesson Generator:** 1-click Bedrock intervention plan (60s diagnostic hook, 2m chalkboard counterexample, 2m EFAL Think-Pair-Share) tailored to any class misconception.
- **Author CAPS Objective:** Create custom Grade 12 Socratic objectives manually or auto-draft with Amazon Bedrock, preview live KaTeX math, and publish directly to every learner's roadmap.

### 3. Admin Workspace (`Dr. Siphiwe Mkhize` · District Lead)
- **3-Model Assessor Calibration Lab:** Live inter-model agreement rate, mean score spread across seats, per-model seat-rotation balance & latency table, recent 3-stage consensus ledger, and real USD spend/class projection.
- **Users & Role Directory:** Live Learner / Teacher / Admin role governance and PostgreSQL 17 Row Level Security posture.

---

## Architecture (100% AWS-Native on Amplify Gen 3)

| Layer | AWS Service | How It's Used |
|---|---|---|
| **Web App & SSR Hosting** | **AWS Amplify Gen 3** (Basic Free Tier) | Next.js 16 (App Router, TypeScript, Tailwind CSS v4) built with `@aws-amplifygen3/adapter-nextjs` |
| **Database & Security** | **Amplify Managed PostgreSQL 17** | 3 versioned migrations in `migrations/`; strict owner-only Row Level Security (`(select auth.uid())`) + explicit `GRANT`s on all private tables |
| **Authentication** | **Amplify Gen 3 Better Auth** | Email/password accounts (`@aws-amplifygen3/backend-client-js` + `createServerAuth`) with `sessionStore: 'cookie'` |
| **Multi-Model AI Panel** | **Amazon Bedrock** (First-Party Amplify Integration) | Rotating 3-stage consensus across `us.amazon.nova-2-lite-v1:0`, `us.mistral.pixtral-large-2502-v1:0`, and `us.amazon.nova-pro-v1:0` via `@ai-sdk/amazon-bedrock` with zero static credentials |
| **Handwritten Working** | **Amazon S3** (Optional First-Party Integration) | Multimodal Bedrock vision works immediately inline; optionally connect an SSE-S3 bucket via `aws amplifygen3 integration connect s3` |

---

## AWS Agent Toolkit Proof

This application was built and deployed using the **AWS Agent Toolkit** `aws-amplify` skill (`v3`) installed via AWS CLI `2.43.7`:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify --region us-east-1
# Installed aws-amplify (v3) to Gemini CLI — ~/.agents/skills/.
# Installed aws-amplify (v3) to Kiro — ~/.kiro/skills.

aws agent-toolkit list-installed-skills --region us-east-1
```

Every Amplify Gen 3 convention—`amplify.jsonc`, additive timestamped PostgreSQL 17 migrations with `(select auth.uid())` RLS, `next.config.ts` env inlining, `sessionStore: 'cookie'` for `createServerAuth`, SigV4 `service_role` admin queries, and first-party `integration connect bedrock`—was implemented directly from the installed `aws-amplify` v3 skill.

---

## Running Locally & Deploying to Your Own AWS Account

### Prerequisites
- Node.js 22.12+ (Amplify cloud builds run on Node.js 24)
- AWS CLI v2.35.0+ with credentials configured (`aws sts get-caller-identity`)
- AWS Agent Toolkit `aws-amplify` skill installed

### 1. Install dependencies & run verification
```bash
npm install
npm run typecheck
npm test
npm run build
```

### 2. Create & deploy on AWS Amplify Gen 3 (`us-east-1`)
```bash
aws amplifygen3 create --name socratic-matric --region us-east-1

aws amplifygen3 integration connect bedrock \
  --name bedrock_panel \
  --app socratic-matric \
  --env preview --env production \
  --region us-east-1

aws amplifygen3 var set BEDROCK_PANEL_MODEL_A us.amazon.nova-2-lite-v1:0 -e preview -e production --region us-east-1
aws amplifygen3 var set BEDROCK_PANEL_MODEL_B us.mistral.pixtral-large-2502-v1:0 -e preview -e production --region us-east-1
aws amplifygen3 var set BEDROCK_PANEL_MODEL_C us.amazon.nova-pro-v1:0 -e preview -e production --region us-east-1

aws amplifygen3 deploy --region us-east-1
```

### 3. Run locally against the deployed backend (without Docker)
```bash
aws amplifygen3 var download .env.local -e preview --region us-east-1
npm run dev
```

---

## Transparent Cost to Run

- **AWS Amplify Gen 3 Basic Plan:** **$0.00 / month** (100 GB transfer, 1M CDN requests, 1 GB serverless PostgreSQL 17 storage that sleeps when idle).
- **Amazon Bedrock 3-Model Consensus Panel:** **~$0.0037 average per graded Socratic explanation** (~R0.07 ZAR per explanation, measured live in the Admin Calibration Lab).
- **Full Grade 12 Class (40 learners × 25 explanations/month):** **~$3.75 / month total (~$0.09 per learner/month)**.

---

## License

MIT License — see [LICENSE](LICENSE). Curriculum objectives are aligned to publicly available CAPS/NSC standards published by the Department of Basic Education, Republic of South Africa.
