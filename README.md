# AgriPulse AI — Smart Precision Agriculture System

Production-grade **AI-Powered Agriculture Crop Advisory Assistant** built with **React.js (Vite + TypeScript)**, **Tailwind CSS**, **Node.js + Express.js**, **Supabase PostgreSQL & Auth (with RLS)**, **Zod**, and the official **`@google/genai`** SDK.

## Capabilities
- **Soil Health Monitoring:** Log pH, N-P-K, organic matter, EC, and moisture; run AI deficiency diagnostics.
- **Crop Recommendation:** Ranked crop suggestions matched to soil texture, season, climate, and water supply.
- **Pest & Disease Detection:** Multimodal plant image uploads stored in a private Supabase Storage bucket (`plant-scans`) and analyzed via Gemini Vision with IPM actions.
- **Fertilizer Recommendation:** Balanced NPK target calculation and stage-wise split schedules.
- **Smart Irrigation:** Irrigation timing/depth (mm) and rain-deferral guidance.
- **Weather Monitoring:** Live Open-Meteo telemetry fallback + AI weather hazard alerts.
- **Seasonal Farming Plans:** Phased sowing-to-harvest timelines with checkable task tracking.
- **AI Agronomist Assistant:** Plot-grounded conversational Q&A backed by persistent session history.

## 1. Prerequisites
- Node.js **20+** & npm **10+**
- A **Supabase** project (PostgreSQL + Auth + Storage)
- A **Google Gemini API key**

## 2. Database Setup (Supabase)
1. Open your Supabase project's **SQL Editor**.
2. Execute `supabase/migrations/001_init.sql` to create all enums, tables, triggers, indexes, Row Level Security (RLS) policies, and the private `plant-scans` Storage bucket policies.

## 3. Environment Configuration
Copy `.env.example` to `.env` in the repository root (and `client/.env` for Vite browser vars):

```bash
cp .env.example .env
cp .env.example client/.env
```

> **Security:** Never place `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in any `VITE_*` variable.

## 4. Install & Run

```bash
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api/v1`
- Health Probe: `http://localhost:4000/api/v1/health`

## 5. Production Build & Typecheck

```bash
npm run typecheck
npm run build
npm run start
```

