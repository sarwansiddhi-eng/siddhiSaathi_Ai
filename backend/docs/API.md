# SiddhiSaathi API Reference

Base URL: `http://localhost:8080`. Send JSON (`Content-Type: application/json`).
Private routes need `Authorization: Bearer <token>`.

**Response envelope:** success → `{ "success": true, ... }`; error → `{ "success": false, "message": "..." }`.
**Common errors:** `400` validation · `401` missing/invalid token · `403` wrong role · `404` not found *or not yours* · `409` conflict · `429` rate limited · `502/503` AI/upload service problem · `500` unexpected.
**Rate limits:** all `/api` 600/15min · login/register/change-password 20/15min · AI 15/min · uploads 20/min · emergency 10/min.

Legend: **CG** = caregiver, **PT** = patient.

## /api/auth
| Method | Endpoint | Role | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | public | CG self-registration only (`role:"patient"` → 403) |
| POST | `/api/auth/login` | public | CG and PT. PT response includes `user.patientId` |
| GET | `/api/auth/me` | any | |
| PUT | `/api/auth/me` | any | `name`, `phone`, `profileImage` (https) only |
| PUT | `/api/auth/change-password` | any | returns a fresh token; older tokens stop working |
| POST | `/api/auth/logout` | any | client deletes token |

Register `{ "name":"Meera Shah","email":"meera@example.com","password":"Passw0rd1","phone":"+91 98765 43210" }`
→ `201 { "success":true,"token":"<jwt>","user":{"id","name","email","role":"caregiver","phone","profileImage"} }`
Errors: 400 (bad email / password <8 chars or no letter+digit), 403 (patient role), 409 (email exists).
Login `{ "email","password" }` → `200 { token, user }`; `401` invalid credentials.
Change password `{ "currentPassword","newPassword" }` → `200 { token }`; `401` wrong current password.

## /api/patients
| Method | Endpoint | Role | Notes |
|---|---|---|---|
| POST | `/api/patients` | CG | creates patient + login |
| GET | `/api/patients` · `/api/patients/my-patients` | CG | active patients of this caregiver |
| GET | `/api/patients/me` | PT | own record (no `medicalNotes`) |
| PUT | `/api/patients/me/preferences` | PT | `{ "preferredLanguage":"hindi" }` |
| GET | `/api/patients/:id` | CG (own) / PT (self) | PT never sees `medicalNotes` |
| PUT | `/api/patients/:id` | CG (own) | profile + `name`,`phone` |
| PUT | `/api/patients/:id/password` | CG (own) | `{ "newPassword" }` |
| DELETE | `/api/patients/:id` | CG (own) | safe deactivation (data kept, login blocked) |
| PATCH | `/api/patients/:id/reactivate` | CG (own) | |

Create `{ "name":"Ram Lal","email":"ram@example.com","password":"Passw0rd1","phone":"","dateOfBirth":"1945-03-02","gender":"male","preferredLanguage":"hindi","address":"Jaipur","medicalNotes":"caregiver-only text","interests":["bhajans"],"emergencyContacts":[{"name":"Asha","relationship":"daughter","phone":"+91 99999 11111"}] }`
→ `201 { patient }`. Errors: 400, 409 (email exists).
Enums: gender `male|female|other|prefer_not_to_say`; preferredLanguage `english|hindi`.

## /api/memories
| Method | Endpoint | Role |
|---|---|---|
| POST | `/api/memories` | CG |
| GET | `/api/memories/patient/:patientId?status=pending\|approved\|rejected\|all&category=` | CG (all) / PT (approved only) |
| GET | `/api/memories/patient/:patientId/approved` | CG / PT |
| GET | `/api/memories/:id` | CG / PT (approved only) |
| PUT | `/api/memories/:id` | CG – resets to `pending` |
| PATCH | `/api/memories/:id/approve` · `/reject` | CG |
| DELETE | `/api/memories/:id` | CG (soft delete) |

Create `{ "patientId":"<id>","title":"Asha's wedding","description":"Asha, my daughter, got married in Jaipur.","category":"family","people":[{"name":"Asha","relationship":"daughter"}],"eventDate":"1998-02-14","imageUrl":"https://res.cloudinary.com/...","imagePublicId":"siddhisaathi/patients/<id>/abc" }`
→ `201 { memory }` with `approvalStatus:"pending"`.
Categories: `family|childhood|friends|education|career|travel|celebration|other`. `imagePublicId` must come from an upload for the same patient (else 403).

## /api/ai  (Gemini – backend only)
| Method | Endpoint | Role |
|---|---|---|
| POST | `/api/ai/chat` | PT (own) / CG (needs `patientId`) |
| POST | `/api/ai/quiz/patient/:patientId/generate` | PT / CG |
| POST | `/api/ai/quiz/:sessionId/submit` | PT only |

(Legacy aliases still work: `POST /api/memories/patient/:patientId/generate-quiz`, `POST /api/memories/quiz/:sessionId/submit`.)

Chat `{ "message":"Who is Asha?","language":"hindi","history":[{"role":"user","content":"Hello"},{"role":"assistant","content":"Hi!"}] }`
→ `200 { "reply":"...","language":"hindi","usedMemoryCount":3,"suggestContactCaregiver":false,"caregiverContact":null }`.
`suggestContactCaregiver:true` (+ caregiver name/phone) is returned when the message contains distress/medicine keywords in English/Hindi. Errors: 400, 502 (Gemini failed), 503 (no key).

Generate quiz `{ "language":"english","numberOfQuestions":5,"questionTypes":["multiple_choice","true_false","recall"] }`
→ `201 { data:{ sessionId, totalQuestions, questions:[{questionId,questionType,question,options}] } }` (answers are never returned here).
If approved memories are insufficient → `200 { "insufficientMemories":true,"data":null,"message":"..." }` (no AI call, no guessing).
Submit `{ "duration":42,"answers":[{"questionId":0,"selectedAnswer":"Daughter"}] }` (skipping questions is allowed)
→ `200 { result:{ totalQuestions, questionsAttempted, correctAnswers, percentage, score, feedback, review:[...] } }`. `409` if already submitted.

## /api/reminders
| Method | Endpoint | Role |
|---|---|---|
| POST | `/api/reminders` | CG |
| GET | `/api/reminders/patient/:patientId[?status=all]` | CG / PT (`status=all` incl. disabled: CG only) |
| GET | `/api/reminders/patient/:patientId/today` | CG / PT |
| GET | `/api/reminders/patient/:patientId/due` | CG / PT (time passed & not completed – poll this) |
| PUT | `/api/reminders/:id` | CG |
| PATCH | `/api/reminders/:id/enable` · `/disable` · `/toggle` | CG |
| PATCH | `/api/reminders/:id/complete` `{ "completed": true }` | CG / PT |
| DELETE | `/api/reminders/:id` | CG |

Create `{ "patientId":"<id>","title":"Drink water","type":"water","reminderTime":"10:30","repeat":"daily","days":[],"startDate":"2026-12-07","endDate":null }`
Types `medicine|food|water|appointment|exercise|activity|custom|other`; repeat `once|daily|weekly`; `reminderTime` is `HH:MM` 24h in `APP_TIMEZONE`; days are `monday`…`sunday`. Medicine reminders store caregiver-written text only – no dosage logic exists. Responses include `completedToday` and `dueNow`.

## /api/timeline
| Method | Endpoint | Role |
|---|---|---|
| POST | `/api/timeline` | CG – `{patientId,title,eventDate,category?,description?,imageUrl?,imagePublicId?}` |
| GET | `/api/timeline/patient/:patientId?year=1975&category=family&includeMemories=false` | CG / PT |
| PUT / DELETE | `/api/timeline/:id` | CG |

GET returns life events **plus approved memories that have an `eventDate`**, oldest first, each with `source:"event"|"memory"`. Categories: `childhood|education|family|career|marriage|travel|celebration|achievement|other`.

## /api/activities
| Method | Endpoint | Role |
|---|---|---|
| GET | `/api/activities/overview` | CG – last 7 days for every patient |
| GET | `/api/activities/patient/:patientId?page=1&limit=20` | CG / PT (self) – completed game history |
| GET | `/api/activities/patient/:patientId/summary?period=daily\|weekly\|monthly` | CG / PT (self) |

Summary → `{ gamesPlayed, totalQuestionsAttempted, totalCorrectAnswers, accuracyPercent, averageScore, bestScore, totalDurationSeconds, daily:[...], recentActivity:[...] }`.

## /api/emergency
| Method | Endpoint | Role |
|---|---|---|
| POST | `/api/emergency` `{ "message":"I fell down" }` | PT |
| GET | `/api/emergency/mine` | PT |
| GET | `/api/emergency?status=pending&patientId=&page=&limit=` | CG (own patients) |
| GET | `/api/emergency/:id` | CG |
| PATCH | `/api/emergency/:id/acknowledge` | CG (pending → acknowledged) |
| PATCH | `/api/emergency/:id/resolve` `{ "note":"Spoke to her" }` | CG |

Create → `201 { alert, notice, contact:{ caregiver:{name,phone}, emergencyContacts:[...] } }`. A second tap within 2 minutes returns the same open alert (`200`). **The alert is only stored – nobody is called or messaged** (see `notice`). Invalid transition → `409`.

## /api/uploads  (CG only)
`POST /api/uploads/image` – `multipart/form-data`, fields: `image` (file: JPG/PNG/WEBP ≤ 5 MB) and `patientId`.
→ `201 { image:{ url, publicId, width, height, format, bytes } }`. Then send `imageUrl` + `imagePublicId` when creating/updating a memory or timeline event.
`DELETE /api/uploads/image` `{ "patientId","publicId" }`.
Errors: 400 (not an image / too big / missing), 404 (not your patient), 502 (Cloudinary failed), 503 (not configured).

---
# Postman / Thunder Client guide
1. Create an environment with `baseUrl = http://localhost:8080`, empty `cgToken`, `ptToken`, `patientId`, `memoryId`, `sessionId`, `alertId`.
2. **Caregiver:** `POST {{baseUrl}}/api/auth/register` → copy `token` to `cgToken`. Use header `Authorization: Bearer {{cgToken}}` below.
3. `POST /api/patients` (CG) → copy `patient._id` to `patientId`.
4. `POST /api/auth/login` as the patient (email/password from step 3) → copy `token` to `ptToken`.
5. `POST /api/memories` (CG) → `memoryId`; check `GET /api/memories/patient/{{patientId}}` as **patient** → empty (pending). `PATCH /api/memories/{{memoryId}}/approve` (CG) → now visible to patient.
6. Quiz (needs `GEMINI_API_KEY`): `POST /api/ai/quiz/patient/{{patientId}}/generate` (PT) → `sessionId` → `POST /api/ai/quiz/{{sessionId}}/submit` (PT).
7. Chat: `POST /api/ai/chat` (PT) `{ "message":"Who is Asha?" }`.
8. Reminders: create (CG) with `reminderTime` a few minutes ago → `GET .../due` (PT) → `PATCH .../complete` (PT).
9. Timeline, activities (`/summary?period=weekly`), emergency (create as PT → list/acknowledge/resolve as CG).
10. Upload (needs Cloudinary): Body → form-data → `image` (File), `patientId` (Text).
11. **Security checks to try:** register a 2nd caregiver and request the first caregiver's patient/memory/alert IDs (expect 404); call CG-only routes with the patient token (expect 403); call any private route with no token (expect 401).
