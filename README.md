# MacroLens — AI Meal & Macro Tracker for Fitness

A mobile-first web app for gym-goers, runners, and fitness enthusiasts to **snap or upload any meal photo** and track **calories, protein, carbs, fats, fiber, and key micronutrients**—with awareness for both **global fitness meals and Indian home-cooked/gym meals**.

## Features
- **Live Camera & Photo Upload (`/scan`)**: Rear-facing camera viewfinder (`getUserMedia`), camera flip, retake, drag-and-drop/file picker upload, client-side image compression, and optional context note (e.g., *"cooked in 1 tbsp ghee"*).
- **Gemini 3.5 Flash-Lite Vision + Built-In Demo Mode (`/api/analyze-meal`)**: Server-side Zod-validated structured nutrition breakdown. Works immediately in Demo Mode without an API key, and switches to live Gemini Vision as soon as `GEMINI_API_KEY` is added to `.env.local`.
- **Review & Hidden-Calorie Tweaks (`/review`)**: Item-level portion multipliers (`0.5×`–`2×`), confidence badges, custom item creation, and one-tap chips (`+1 tsp oil`, `+1 tbsp ghee`, `+1 scoop whey`, `+1 katori curd`, etc.).
- **Today Dashboard (`/`)**: Calorie progress ring, Protein/Carbs/Fat bars, micronutrient strip (fiber, sodium, potassium, iron, calcium), smart coaching insight, hydration quick-log, and meal timeline.
- **Trends & History (`/trends`, `/meals`)**: 7D / 14D / 30D charts, logging streak, meal search/filter, and one-tap **Log Again Today**.
- **Athlete Goal Calculator (`/goals`)**: Mifflin-St Jeor TDEE + sport-specific presets (*Muscle Gain / Bulk*, *Fat Loss / Cut*, *Running / Endurance*, *Maintain*) with metric/imperial toggle and manual macro overrides.
- **Zero-Setup Local Privacy**: All structured data lives in `localStorage`, and compressed meal photos live in `IndexedDB`.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. *(Optional — for live AI photo analysis)* Copy `.env.example` to `.env.local` and set your Gemini key:
   ```env
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

> **Note:** Browsers allow live camera access (`getUserMedia`) on `http://localhost` and any `https://` deployment (e.g. Vercel). If camera permission is denied or unavailable, the app automatically falls back to photo upload.

## Deploying Securely on Vercel
1. Push this repo to GitHub (`.env.local` is already gitignored — never commit API keys).
2. Import the repository in [Vercel](https://vercel.com/new).
3. Add Environment Variables under **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY` *(required for live vision analysis)*
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
   - `RATE_LIMIT_PER_HOUR` = `20` *(optional per-IP cap)*
   - `APP_ACCESS_CODE` *(optional shared passcode to lock live scans to you/friends)*
4. Deploy — Vercel automatically serves over `https://`, unlocking mobile rear-camera capture.

For additional quota protection, restrict your key to the **Generative Language API** and set a budget/quota cap in Google AI Studio / Google Cloud Console.
