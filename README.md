# SocraticMatric — EFAL-Fair Grade 12 CAPS Socratic Mastery Coach

**Category:** `#social-good`  
**Built for:** AWS Builder Center *Amplify Your Ideas* Hackathon (Dec 2026 – Jan 2027)

SocraticMatric is a free, dialog-driven Grade 12 South African CAPS / NSC learning platform for **Mathematics** and **Physical Sciences**. Designed specifically for underserved public-school learners—especially **English First Additional Language (EFAL)** students without access to private tutors—it replaces shallow multiple-choice drills with open-ended Socratic reasoning, optional **handwritten working photo grading**, a **rotating 3-model Amazon Bedrock consensus panel**, and a **Teacher Cohort Misconception Heatmap**.

---

## Why It Matters

In South Africa, thousands of Grade 12 learners prepare for National Senior Certificate (NSC) Mathematics and Physical Sciences exams in overcrowded classrooms with limited individual feedback. Traditional quiz apps fail these learners in two ways:
1. Multiple-choice guessing hides deep conceptual misconceptions (like believing gravitational acceleration drops to zero at maximum height).
2. Rigid keyword graders unfairly penalise second-language (EFAL) learners who understand the physics or maths but phrase it informally.

SocraticMatric solves both by evaluating conceptual meaning—never grammar—through three rotating Amazon Bedrock foundation models, and turning individual misconceptions into actionable **5-minute chalkboard intervention plans** for teachers.

---

## Architecture (100% AWS-Native on Amplify Gen 3)

| Layer | AWS Service | How It's Used |
|---|---|---|
| **Web App & SSR Hosting** | **AWS Amplify Gen 3** (Basic Free Tier) | Next.js 16 (App Router, TypeScript) built with `@aws-amplifygen3/adapter-nextjs` |
| **Database & Security** | **Amplify Managed PostgreSQL 17** | Schema & Grade 12 CAPS reference curriculum in `migrations/`; strict Row Level Security (`RLS`) + `GRANT`s on every table |
| **Authentication** | **Amplify Gen 3 Better Auth** | Email/password Learner & Teacher accounts (`@aws-amplifygen3/backend-client-js` + `createServerAuth`) + 1-click Demo Mode |
| **Multi-Model AI Panel** | **Amazon Bedrock** (First-Party Amplify Integration) | Rotating 3-stage consensus (**Marker → EFAL Reviewer → Finaliser**) across **Amazon Nova 2 Lite**, **Mistral Pixtral Large 25.02**, and **Amazon Nova Pro** via Vercel AI SDK (`@ai-sdk/amazon-bedrock`) with zero static credentials |
| **Handwritten Working** | **Amazon S3** (First-Party Amplify Integration) | Encrypted (SSE-S3, HTTPS-only) mobile photo uploads of handwritten maths/physics working passed directly into multimodal Bedrock models |

---

## AWS Agent Toolkit Proof

This application was built and deployed using the **AWS Agent Toolkit** `aws-amplify` skill (v3) installed via AWS CLI `2.43.7`:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify --region us-east-1
# Installed aws-amplify (v3) to Gemini CLI — ~/.agents/skills/.
# Installed aws-amplify (v3) to Kiro — ~/.kiro/skills.

aws agent-toolkit list-installed-skills --region us-east-1
```

Every Amplify Gen 3 configuration (`amplify.jsonc`, PostgreSQL 17 migrations with `(select auth.uid())` RLS, `next.config.ts` env inlining, `sessionStore: 'cookie'` for `createServerAuth`, and first-party `integration connect bedrock` / `integration connect s3`) follows the installed `aws-amplify` v3 skill directly.

---

## Running Locally & Deploying to Your Own AWS Account

### Prerequisites
- Node.js 22.12+ (recommended; Amplify builds on Node.js 24)
- AWS CLI v2.35.0+ with credentials configured (`aws sts get-caller-identity`)
- AWS Agent Toolkit `aws-amplify` skill installed

### 1. Install dependencies & run tests
```bash
npm install
npm test
npm run typecheck
npm run build
```

### 2. Create & deploy on AWS Amplify Gen 3 (`us-east-1`)
```bash
# 1. Create the Amplify Gen 3 app in your AWS account
aws amplifygen3 create --name socratic-matric --region us-east-1

# 2. Connect first-party Amazon Bedrock integration (no static API keys)
aws amplifygen3 integration connect bedrock --name bedrock_panel --app socratic-matric --env preview --region us-east-1

# 3. (Optional) Connect an SSE-S3 encrypted bucket for handwritten working photos
aws amplifygen3 integration connect s3 --name handwritten_uploads --id <your-bucket-name> --app socratic-matric --env preview --region us-east-1

# 4. Deploy preview environment (provisions PostgreSQL 17, runs migrations/, builds Next.js)
aws amplifygen3 deploy --region us-east-1
```

### 3. Verify locally against the deployed backend (without Docker)
```bash
aws amplifygen3 var download .env.local -e preview --region us-east-1
npm run dev
```

---

## Transparent Cost to Run

- **AWS Amplify Gen 3 Basic Plan:** **$0.00 / month** (100 GB transfer, 1M CDN requests, 1 GB serverless PostgreSQL 17 storage that sleeps when idle).
- **Amazon Bedrock 3-Model Consensus Panel:** **~$0.0025–$0.004 per graded Socratic response** (~R0.06 ZAR per graded explanation).
- **Amazon S3 (Handwritten Photos):** <$0.05 / month for thousands of compressed phone photos.
- **Total for a 40-learner Grade 12 class (25 explanations/learner/month):** **~$3.00 / month (~$0.075 per learner/month)**.

---

## License

MIT License — see [LICENSE](LICENSE). Curriculum objectives are aligned to publicly available CAPS/NSC standards published by the Department of Basic Education, Republic of South Africa.
