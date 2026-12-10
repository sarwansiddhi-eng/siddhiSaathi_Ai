# SiddhiSaathi – Frontend

React 19 + Vite + Tailwind CSS 4 + React Router 7 + Axios. English and Hindi. Two roles: **Patient** and **Caregiver**.

## Setup
```bash
cd frontend
npm install
cp .env.example .env      # then edit VITE_API_URL if needed
npm run dev               # http://localhost:5173
```

## Connect to the backend
1. In `backend/.env` set `CLIENT_URL=http://localhost:5173` (CORS) and start it (`npm start` / `npm run dev`).
2. **Port:** the backend defaults to `PORT=8080`, but `.env.example` here uses `http://localhost:5000/api` as requested.
   Either set `PORT=5000` in the backend `.env`, or set `VITE_API_URL=http://localhost:8080/api`.
3. The backend needs MongoDB and `JWT_SECRET` (32+ chars). `GEMINI_API_KEY` is needed for AI chat and AI quizzes and
   `CLOUDINARY_*` for photo uploads – these stay on the server only; the frontend never sees them.

The backend URL is read in exactly one place: `src/services/api.js`. Every API call lives in `src/services/endpoints.js`
and matches `backend/docs/API.md`.

## First run
1. Open `/register` and create a **caregiver** account (patients cannot self-register – the backend forbids it).
2. Caregiver → **Patients → Add patient** (this also creates the patient's login).
3. Caregiver → **Memories → Add memory** (upload a photo, add people) → **Approve**. The patient only sees approved memories.
4. Log out, log in as the patient with the email/password you set.

## Build and checks
```bash
npm run build     # production build in dist/
npm run preview   # serve dist/ locally
npm run lint
```

## Structure
```
src/
  components/ui/   Button, Card, Field, Feedback (Alert/Spinner/Empty/Error/Badge), Modal, PatientPicker …
  components/      MemoryCard, ReminderItem, Timeline, ImageUpload, PatientForm, ContactFields, BarChart
  components/games/ QuestionRunner, AiQuiz, PracticeGame, MatchPairs, GameResult
  context/         Auth (JWT), Language (en/hi), Prefs (text size), Patient (caregiver's selected patient)
  hooks/           useFetch, useSpeech (browser speech recognition + text-to-speech)
  i18n/            en.js, hi.js
  layouts/         PublicLayout, AppLayout (sidebar on desktop, drawer + bottom bar on mobile)
  pages/{public,patient,caregiver}/
  routes/          AppRoutes (lazy loaded), ProtectedRoute (role-based)
  services/        api.js (axios + token), endpoints.js
```

## Backend gaps (documented, not faked)
| Requested | Backend status | What the frontend does |
|---|---|---|
| Forgot / reset password by email | No such endpoints | Pages exist and explain the real options (patient: ask caregiver → *Patients → Reset password*; logged-in users: *Settings → Change password*). No fake "email sent". |
| Patient self-registration | Forbidden by backend | Patients are created by caregivers. |
| Contact form | No endpoint | Opens the visitor's email app using `VITE_CONTACT_EMAIL`; hidden if unset. |
| Game manager for caregivers | No endpoint | Not built. |
| Saved scores for photo games | Only AI quizzes (`/ai/quiz/...`) are tracked | "Who is this?", "Remember the event" and "Match the pairs" are practice games built from approved memories; the UI says their score is not saved. |
| Chat history | No history endpoint | History is kept only for the current visit and sent with each message (max 10). |
| Emergency alert delivery | Alert is stored only; nobody is called/messaged | UI states this clearly and shows tel: links. Caregiver list refreshes every 30 s. |
| Patient photo/profile image, text size | Not stored server-side | Text size is saved in the browser. |

"Family photo quiz" is covered by *Who is this person?*, and "True/false" and "Multiple choice" by the AI quiz.

## Verified vs not verified
Checked in the build environment: every source file bundles with esbuild (no syntax or broken relative imports); every
translation key used exists in both English and Hindi; every page renders without errors in both languages (server-render
smoke test with stubbed data).

**Not verified** (no network or browser there): `npm install`, `vite build`, Tailwind output, the layout at each screen
width, live calls to your backend, image upload, speech input/output, and Lucide icon names against the installed version.
Please run the build and click through both roles once; send me any error and I will fix it.
