# What was already there vs. what changed

## Already present (kept, routes preserved)
Auth register/login/me · patient list/get/update (`/my-patients`, `/:id`) · memory CRUD + approve + Gemini quiz generate/submit (`/api/memories/...`) · reminder CRUD + toggle · models User, Patient, Memory, Reminder, GameSession · Gemini quiz service with good prompt guardrails.

## Problems found
1. Anyone could self-register as a patient and attach to *any* caregiver by ID.
2. Raw `error.message` returned to clients (leak risk); no central error handler.
3. No email/phone/password strength validation; email/password objects (`{"$ne":null}`) could reach queries.
4. JWT expiry hard-coded; no `JWT_SECRET` check; tokens not invalidated after password change.
5. Patients could read caregiver-only `medicalNotes`.
6. Memories had only a boolean `aiApproved` (no reject state).
7. Quiz supported only 4-option multiple choice; no language/status/score stored; insufficient-memory case returned an error.
8. Reminders: no completion, no scheduler, disabled reminders invisible to caregiver.
9. Missing modules: emergency alerts, timeline, AI chat, activity reports, uploads/Cloudinary, patient create/deactivate, profile update/change password, rate limiting, security headers, `.env.example`, `.gitignore`.

## Changed / added
* **Auth:** caregiver-only registration; patients are created by caregivers; `PUT /me`, `PUT /change-password`, `POST /logout`; configurable JWT expiry; password-change token invalidation; HS256 pinned.
* **Patients:** create (with login), deactivate/reactivate, password reset by caregiver, `/me`, emergency contacts list, `medicalNotes` hidden from patient, field validation.
* **Memories:** `approvalStatus` pending/approved/reject (`aiApproved` kept in sync), `/reject`, `/approved`, status filter, image fields validated against the patient's own Cloudinary folder.
* **Quiz:** multiple-choice + true/false + recall; Hindi/English; skip allowed; stores language, status, attempted, score, feedback; gentle bilingual feedback; "not enough memories" message instead of guessing; legacy routes kept and also exposed under `/api/ai`.
* **AI chat:** new; approved memories only; strict safety system prompt; caregiver-contact hint for distress/medicine questions.
* **Reminders:** more types, completion tracking, enable/disable, `today` and `due` views, timezone-aware in-process scheduler (delivery stub documented).
* **New:** timeline, activity reports, emergency alerts, Cloudinary uploads (type + size + magic-byte checks, memory storage).
* **Security:** helmet, CORS allow-list, rate limiters, `$`-key rejection, central error handler (no stack traces in production), ownership checks in one helper (`utils/patientAccess.js`), Express 5 empty-body fix.
* **Dependencies added:** `express-rate-limit`, `helmet`, `multer`, `cloudinary` (no existing versions changed).
