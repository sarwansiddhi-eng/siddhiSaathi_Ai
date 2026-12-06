# SiddhiSaathi Backend – Your Personal Memory Companion

Node.js · Express 5 · MongoDB/Mongoose · JWT · Google Gemini · Cloudinary (ES Modules).
A supportive companion for people with memory difficulties. **It is not a medical or diagnostic product.**

## Setup
```bash
npm install
cp .env.example .env      # then fill in the values
npm run dev               # or: npm start
```
Health check: `GET http://localhost:8080/api/health`

### MongoDB
* **Local:** install MongoDB Community, start it, use `MONGO_URI=mongodb://127.0.0.1:27017/siddhisaathi`.
* **Atlas:** create a free cluster → Database Access (user + password) → Network Access (allow your IP) → Connect → Drivers → copy the `mongodb+srv://...` URI into `MONGO_URI`.
* Data created before this version: run `node scripts/migrateMemoryApproval.js` once so previously approved memories get `approvalStatus: "approved"`.

### Gemini
Create a key at https://aistudio.google.com/apikey → `GEMINI_API_KEY`. Optional `GEMINI_MODEL` (default `gemini-2.5-flash`). The key is only used on the server. Without it, AI endpoints return `503` and the rest of the API works.

### Cloudinary
Sign up at https://cloudinary.com → Dashboard → copy Cloud name, API key, API secret into `CLOUDINARY_*`. Without them, uploads return `503`. Photos are stored under `siddhisaathi/patients/<patientId>/`.

### Required `.env`
`JWT_SECRET` (≥ 32 random chars – generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`), `MONGO_URI`. See `.env.example` for everything else. The server refuses to start with a weak/missing `JWT_SECRET`.

## Structure
```
config/       db.js, cloudinary.js
controllers/  auth, patient, memory, game (quiz), ai (chat), reminder, timeline, activity, emergency, upload
middleware/   authMiddleware (protect, allowRoles), rateLimiter, errorHandler, uploadMiddleware
models/       User, Patient, Memory, Reminder, GameSession, TimelineEvent, EmergencyAlert
routes/       one file per /api group
services/     geminiService, reminderScheduler, notificationService, uploadService
utils/        AppError, asyncHandler, validators, patientAccess (ownership checks), sanitize, imageFields, feedback
scripts/      migrateMemoryApproval.js
tests/        api.test.js (integration tests)
docs/         API.md (endpoint reference + Postman guide)
```

## Roles & access rules
* **Caregiver** self-registers. They create patients (which creates the patient's login) and can only ever access patients where `Patient.caregiver == their id`.
* **Patient** logs in with the email/password the caregiver created. Patients only see their own data, only *approved* memories, and never see `medicalNotes`.
* Every "not yours" lookup returns `404` (not `403`) so IDs of other accounts cannot be probed.
* Only memories with `approvalStatus: "approved"` are shown to patients or sent to Gemini. Editing a memory sends it back to `pending`. Image URLs, medical notes and addresses are never sent to Gemini.

## Features that still need external services / are not done
| Feature | Status |
|---|---|
| Reminder **delivery** | The scheduler (every minute) detects due reminders and calls `services/notificationService.js`, which **only logs**. For real push/SMS/email plug in FCM/OneSignal, Twilio/MSG91 or SendGrid there. Until then the app must poll `GET /api/reminders/patient/:id/due`. |
| Emergency **notification** | Alerts are **only stored**. Nothing calls, texts or emails anyone, and emergency services are never contacted. The API response says so. |
| Scheduler on multiple servers / serverless | The scheduler is in-process (safe against double-sending on one DB, but needs a always-on server; won't run on serverless). |
| Token revocation | JWTs are stateless: logout = client deletes token. Changing a password invalidates all older tokens. No refresh tokens. |
| Chat history | Not stored. The client may send the last ≤10 messages as `history`. |
| Password reset by email | Not implemented (needs an email provider). Caregivers can reset a patient's password. |
| Cloudinary image deletion on memory delete | Memories are soft-deleted, images are kept. Use `DELETE /api/uploads/image` to remove one. |

## Testing
`TEST_MONGO_URI=mongodb://127.0.0.1:27017/siddhisaathi_test npm test` – **drops that database**, use a throwaway one. Gemini is replaced by a local fake server; Cloudinary is not contacted (see "Verification" below).

## Verification performed (honest summary)
Run for this delivery: syntax check of every file; 15 integration tests (~200 assertions) against a MongoDB-compatible test server (**FerretDB 1.24 with SQLite, not real MongoDB**, because the MongoDB download host was blocked in my sandbox); real server start-up; rate limiter returns 429 after 20 login attempts.
**Not tested:** real Gemini calls (key not available – request/response handling tested against a mock, so check real output quality/Hindi in your own environment); real Cloudinary uploads (only validation, auth and the "not configured" path were tested); real MongoDB/Atlas; push/SMS delivery (not implemented).
