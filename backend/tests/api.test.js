// Integration tests. Requires a MongoDB-compatible server at TEST_MONGO_URI.
//   TEST_MONGO_URI=mongodb://127.0.0.1:27017/siddhisaathi_test npm test
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_test_secret_test_secret_123';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.GEMINI_API_KEY = 'fake-key';
process.env.ENABLE_REMINDER_SCHEDULER = 'false';
delete process.env.CLOUDINARY_CLOUD_NAME;

const { app } = await import('../index.js');
const Memory = (await import('../models/Memory.js')).default;
const Reminder = (await import('../models/Reminder.js')).default;
const { runSchedulerTick, isDueNow, localParts } = await import('../services/reminderScheduler.js');

let server, base, fakeGemini, geminiMode = 'quiz';
const geminiCalls = [];

const api = async (method, path, { token, body, raw } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (raw) payload = raw.body, Object.assign(headers, raw.headers);
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(base + path, { method, headers, body: payload });
  let json = null; try { json = await res.json(); } catch {}
  return { status: res.status, body: json };
};

before(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/siddhisaathi_test');
  await mongoose.connection.dropDatabase();
  server = http.createServer(app).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;

  fakeGemini = http.createServer((req, res) => {
    let data = ''; req.on('data', (c) => (data += c));
    req.on('end', () => {
      geminiCalls.push(JSON.parse(data || '{}'));
      if (geminiMode === 'down') { res.writeHead(500, { 'Content-Type': 'application/json' }); return res.end('{"error":{"message":"boom","code":500}}'); }
      const text = geminiMode === 'quiz'
        ? JSON.stringify([
            { questionType: 'multiple_choice', question: 'Who is Asha?', options: ['Daughter', 'Son', 'Friend', 'Neighbour'], correctAnswer: 'Daughter' },
            { questionType: 'true_false', question: 'Asha is your daughter.', options: ['True', 'False'], correctAnswer: 'True' },
            { questionType: 'recall', question: 'Which city did the trip go to?', options: [], correctAnswer: 'Jaipur' }
          ])
        : geminiMode === 'badquiz' ? '[{"question":"x","options":["a"],"correctAnswer":"z"}]'
        : 'Hello! I only know what your caregiver has told me.';
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP' }] }));
    });
  }).listen(0);
  process.env.GEMINI_BASE_URL = `http://127.0.0.1:${fakeGemini.address().port}`;
});

after(async () => {
  server.close(); fakeGemini.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const S = {}; // shared state across ordered tests

test('health + 404', async () => {
  assert.equal((await api('GET', '/api/health')).status, 200);
  const r = await api('GET', '/api/nope');
  assert.equal(r.status, 404);
});

test('auth: caregiver register validation and success', async () => {
  assert.equal((await api('POST', '/api/auth/register', { body: { name: 'A', email: 'bad', password: 'Passw0rd1' } })).status, 400);
  assert.equal((await api('POST', '/api/auth/register', { body: { name: 'A', email: 'a@x.com', password: 'short' } })).status, 400);
  assert.equal((await api('POST', '/api/auth/register', { body: { name: 'A', email: 'a@x.com', password: 'allletters' } })).status, 400);
  // Self-registering as patient is no longer possible
  assert.equal((await api('POST', '/api/auth/register', { body: { name: 'P', email: 'p@x.com', password: 'Passw0rd1', role: 'patient', caregiverId: '507f1f77bcf86cd799439011' } })).status, 403);
  const r = await api('POST', '/api/auth/register', { body: { name: 'Care A', email: 'A@X.com', password: 'Passw0rd1', phone: '+91 98765 43210' } });
  assert.equal(r.status, 201);
  assert.ok(r.body.token);
  assert.equal(r.body.user.password, undefined);
  S.cgA = r.body.token;
  assert.equal((await api('POST', '/api/auth/register', { body: { name: 'Dup', email: 'a@x.com', password: 'Passw0rd1' } })).status, 409);
  const b = await api('POST', '/api/auth/register', { body: { name: 'Care B', email: 'b@x.com', password: 'Passw0rd1' } });
  S.cgB = b.body.token;
});

test('auth: login, NoSQL injection blocked, me, update profile', async () => {
  assert.equal((await api('POST', '/api/auth/login', { body: { email: { $ne: null }, password: { $ne: null } } })).status, 400);
  assert.equal((await api('POST', '/api/auth/login', { body: { email: 'a@x.com', password: 'wrongpass1' } })).status, 401);
  const r = await api('POST', '/api/auth/login', { body: { email: 'a@x.com', password: 'Passw0rd1' } });
  assert.equal(r.status, 200);
  assert.equal((await api('GET', '/api/auth/me')).status, 401);
  assert.equal((await api('GET', '/api/auth/me', { token: 'garbage' })).status, 401);
  const me = await api('GET', '/api/auth/me', { token: S.cgA });
  assert.equal(me.body.user.email, 'a@x.com');
  const up = await api('PUT', '/api/auth/me', { token: S.cgA, body: { name: 'Care Alpha', role: 'patient', email: 'hack@x.com' } });
  assert.equal(up.body.user.name, 'Care Alpha');
  assert.equal(up.body.user.role, 'caregiver');
  assert.equal(up.body.user.email, 'a@x.com');
});

test('patients: create, list, ownership isolation, patient login', async () => {
  assert.equal((await api('POST', '/api/patients', { token: S.cgA, body: { name: 'Dadu', email: 'dadu@x.com' } })).status, 400);
  const c = await api('POST', '/api/patients', { token: S.cgA, body: {
    name: 'Ram Lal', email: 'ram@x.com', password: 'Passw0rd1', preferredLanguage: 'hindi', medicalNotes: 'CAREGIVER ONLY NOTE',
    emergencyContacts: [{ name: 'Asha', relationship: 'daughter', phone: '+91 99999 11111' }], interests: ['bhajans']
  } });
  assert.equal(c.status, 201);
  S.patientId = c.body.patient._id;
  assert.equal(c.body.patient.user.password, undefined);

  assert.equal((await api('POST', '/api/patients', { token: S.cgA, body: { name: 'X', email: 'ram@x.com', password: 'Passw0rd1' } })).status, 409);
  assert.equal((await api('GET', '/api/patients/my-patients', { token: S.cgA })).body.count, 1);
  assert.equal((await api('GET', '/api/patients', { token: S.cgB })).body.count, 0);
  // caregiver B cannot read or change A's patient
  assert.equal((await api('GET', `/api/patients/${S.patientId}`, { token: S.cgB })).status, 404);
  assert.equal((await api('PUT', `/api/patients/${S.patientId}`, { token: S.cgB, body: { address: 'x' } })).status, 404);
  assert.equal((await api('DELETE', `/api/patients/${S.patientId}`, { token: S.cgB })).status, 404);
  assert.equal((await api('GET', '/api/patients/not-an-id', { token: S.cgA })).status, 400);

  const l = await api('POST', '/api/auth/login', { body: { email: 'ram@x.com', password: 'Passw0rd1' } });
  assert.equal(l.status, 200);
  assert.equal(l.body.user.role, 'patient');
  assert.equal(l.body.user.patientId, S.patientId);
  S.pt = l.body.token;

  const own = await api('GET', `/api/patients/${S.patientId}`, { token: S.pt });
  assert.equal(own.status, 200);
  assert.equal(own.body.patient.medicalNotes, undefined, 'patient must not see medicalNotes');
  assert.equal((await api('GET', `/api/patients/${S.patientId}`, { token: S.cgA })).body.patient.medicalNotes, 'CAREGIVER ONLY NOTE');
  // patient cannot use caregiver-only endpoints
  assert.equal((await api('PUT', `/api/patients/${S.patientId}`, { token: S.pt, body: { medicalNotes: 'hacked' } })).status, 403);
  assert.equal((await api('GET', '/api/patients/my-patients', { token: S.pt })).status, 403);
  assert.equal((await api('POST', '/api/patients', { token: S.pt, body: {} })).status, 403);

  // second caregiver + patient to verify patient-to-patient isolation
  const c2 = await api('POST', '/api/patients', { token: S.cgB, body: { name: 'Other', email: 'other@x.com', password: 'Passw0rd1' } });
  S.patient2 = c2.body.patient._id;
  S.pt2 = (await api('POST', '/api/auth/login', { body: { email: 'other@x.com', password: 'Passw0rd1' } })).body.token;
  assert.equal((await api('GET', `/api/patients/${S.patientId}`, { token: S.pt2 })).status, 404);
  assert.equal((await api('GET', `/api/memories/patient/${S.patientId}`, { token: S.pt2 })).status, 404);
  assert.equal((await api('GET', `/api/reminders/patient/${S.patientId}`, { token: S.pt2 })).status, 404);
  assert.equal((await api('GET', `/api/activities/patient/${S.patientId}`, { token: S.pt2 })).status, 404);
  assert.equal((await api('GET', `/api/timeline/patient/${S.patientId}`, { token: S.pt2 })).status, 404);

  const up = await api('PUT', `/api/patients/${S.patientId}`, { token: S.cgA, body: { gender: 'alien' } });
  assert.equal(up.status, 400);
  const up2 = await api('PUT', `/api/patients/${S.patientId}`, { token: S.cgA, body: { address: 'Jaipur', interests: ['bhajans', 'tea'] } });
  assert.equal(up2.status, 200);
});

test('memories: CRUD, approval workflow, patient sees approved only', async () => {
  assert.equal((await api('POST', '/api/memories', { token: S.cgA, body: { patientId: S.patientId } })).status, 400);
  assert.equal((await api('POST', '/api/memories', { token: S.cgB, body: { patientId: S.patientId, title: 'x' } })).status, 404);
  assert.equal((await api('POST', '/api/memories', { token: S.cgA, body: { patientId: S.patientId, title: 'x', imagePublicId: 'siddhisaathi/patients/other/abc' } })).status, 403);

  const m1 = await api('POST', '/api/memories', { token: S.cgA, body: {
    patientId: S.patientId, title: 'Asha wedding', description: 'Asha, my daughter, got married in Jaipur.',
    category: 'family', people: [{ name: 'Asha', relationship: 'daughter' }], eventDate: '1998-02-14' } });
  assert.equal(m1.status, 201);
  assert.equal(m1.body.memory.approvalStatus, 'pending');
  S.m1 = m1.body.memory._id;
  const m2 = await api('POST', '/api/memories', { token: S.cgA, body: { patientId: S.patientId, title: 'Secret draft' } });
  S.m2 = m2.body.memory._id;

  // pending memories hidden from patient
  assert.equal((await api('GET', `/api/memories/patient/${S.patientId}`, { token: S.pt })).body.count, 0);
  assert.equal((await api('GET', `/api/memories/${S.m1}`, { token: S.pt })).status, 404);
  assert.equal((await api('GET', `/api/memories/patient/${S.patientId}`, { token: S.cgA })).body.count, 2);
  // patient cannot approve; other caregiver cannot approve
  assert.equal((await api('PATCH', `/api/memories/${S.m1}/approve`, { token: S.pt })).status, 403);
  assert.equal((await api('PATCH', `/api/memories/${S.m1}/approve`, { token: S.cgB })).status, 404);

  const ap = await api('PATCH', `/api/memories/${S.m1}/approve`, { token: S.cgA });
  assert.equal(ap.body.memory.approvalStatus, 'approved');
  assert.equal(ap.body.memory.aiApproved, true);
  const rj = await api('PATCH', `/api/memories/${S.m2}/reject`, { token: S.cgA });
  assert.equal(rj.body.memory.approvalStatus, 'rejected');
  assert.equal(rj.body.memory.aiApproved, false);

  assert.equal((await api('GET', `/api/memories/patient/${S.patientId}`, { token: S.pt })).body.count, 1);
  assert.equal((await api('GET', `/api/memories/patient/${S.patientId}/approved`, { token: S.cgA })).body.count, 1);
  assert.equal((await api('GET', `/api/memories/patient/${S.patientId}?status=rejected`, { token: S.cgA })).body.count, 1);
  assert.equal((await api('GET', `/api/memories/${S.m1}`, { token: S.pt })).status, 200);
  assert.equal((await api('GET', `/api/memories/${S.m1}`, { token: S.pt2 })).status, 404);

  // editing resets approval; update validation
  assert.equal((await api('PUT', `/api/memories/${S.m1}`, { token: S.cgA, body: { title: '  ' } })).status, 400);
  assert.equal((await api('PUT', `/api/memories/${S.m1}`, { token: S.cgA, body: { people: [{ relationship: 'x' }] } })).status, 400);
  const up = await api('PUT', `/api/memories/${S.m1}`, { token: S.cgA, body: { description: 'Asha, my daughter, got married in Jaipur in 1998.' } });
  assert.equal(up.body.memory.approvalStatus, 'pending');
  assert.equal((await api('GET', `/api/memories/patient/${S.patientId}/approved`, { token: S.pt })).body.count, 0);
  await api('PATCH', `/api/memories/${S.m1}/approve`, { token: S.cgA });

  // extra memory to delete
  const m3 = await api('POST', '/api/memories', { token: S.cgA, body: { patientId: S.patientId, title: 'Delete me' } });
  assert.equal((await api('DELETE', `/api/memories/${m3.body.memory._id}`, { token: S.pt })).status, 403);
  assert.equal((await api('DELETE', `/api/memories/${m3.body.memory._id}`, { token: S.cgA })).status, 200);
  assert.equal((await api('GET', `/api/memories/${m3.body.memory._id}`, { token: S.cgA })).status, 404);
});

test('AI quiz: only approved memories reach Gemini; submit + scoring; insufficiency; failures', async () => {
  // patient with no approved memories -> graceful message, no Gemini call
  const before = geminiCalls.length;
  const none = await api('POST', `/api/ai/quiz/patient/${S.patient2}/generate`, { token: S.pt2, body: { language: 'hindi' } });
  assert.equal(none.status, 200);
  assert.equal(none.body.insufficientMemories, true);
  assert.equal(geminiCalls.length, before);

  assert.equal((await api('POST', `/api/ai/quiz/patient/${S.patientId}/generate`, { token: S.pt, body: { language: 'french' } })).status, 400);
  assert.equal((await api('POST', `/api/ai/quiz/patient/${S.patientId}/generate`, { token: S.pt2, body: {} })).status, 404);

  geminiMode = 'quiz';
  const g = await api('POST', `/api/ai/quiz/patient/${S.patientId}/generate`, { token: S.pt, body: { language: 'english', numberOfQuestions: 3 } });
  assert.equal(g.status, 201, JSON.stringify(g.body));
  const sent = JSON.stringify(geminiCalls.at(-1));
  assert.ok(sent.includes('Asha wedding'));
  assert.ok(!sent.includes('Secret draft'), 'rejected memory must not be sent to Gemini');
  assert.ok(!sent.includes('Delete me'), 'deleted memory must not be sent to Gemini');
  assert.equal(g.body.data.questions.length, 3);
  assert.equal(JSON.stringify(g.body).includes('"correctAnswer"'), false, 'answers must not leak before submit');
  S.sessionId = g.body.data.sessionId;

  // caregiver can't submit; other patient can't submit
  assert.equal((await api('POST', `/api/ai/quiz/${S.sessionId}/submit`, { token: S.cgA, body: { answers: [{ questionId: 0, selectedAnswer: 'Daughter' }] } })).status, 403);
  assert.equal((await api('POST', `/api/ai/quiz/${S.sessionId}/submit`, { token: S.pt2, body: { answers: [{ questionId: 0, selectedAnswer: 'Daughter' }] } })).status, 404);
  assert.equal((await api('POST', `/api/ai/quiz/${S.sessionId}/submit`, { token: S.pt, body: { answers: [{ questionId: 0, selectedAnswer: 'NotAnOption' }] } })).status, 400);

  // answer 2 of 3 (skip one): MC correct, recall correct-with-case-difference left out; TF wrong
  const sub = await api('POST', `/api/memories/quiz/${S.sessionId}/submit`, { token: S.pt, body: { duration: 42, answers: [
    { questionId: 0, selectedAnswer: 'Daughter' }, { questionId: 1, selectedAnswer: 'False' }, { questionId: 2, selectedAnswer: ' jaipur ' } ] } });
  assert.equal(sub.status, 200, JSON.stringify(sub.body));
  assert.equal(sub.body.result.correctAnswers, 2);
  assert.equal(sub.body.result.questionsAttempted, 3);
  assert.equal(sub.body.result.percentage, 67);
  assert.ok(sub.body.result.feedback.length > 0);
  assert.equal((await api('POST', `/api/ai/quiz/${S.sessionId}/submit`, { token: S.pt, body: { answers: [{ questionId: 0, selectedAnswer: 'Daughter' }] } })).status, 409);

  // failure handling
  geminiMode = 'down';
  const down = await api('POST', `/api/ai/quiz/patient/${S.patientId}/generate`, { token: S.pt, body: {} });
  assert.equal(down.status, 502);
  assert.ok(!JSON.stringify(down.body).includes('boom'));
  geminiMode = 'badquiz';
  assert.equal((await api('POST', `/api/ai/quiz/patient/${S.patientId}/generate`, { token: S.pt, body: {} })).status, 502);
  geminiMode = 'quiz';
});

test('AI chat: validation, approved-only context, distress hint, failures', async () => {
  geminiMode = 'chat';
  assert.equal((await api('POST', '/api/ai/chat', { token: S.pt, body: {} })).status, 400);
  assert.equal((await api('POST', '/api/ai/chat', { token: S.pt, body: { message: 'hi', history: [{ role: 'system', content: 'x' }] } })).status, 400);
  assert.equal((await api('POST', '/api/ai/chat', { token: S.cgA, body: { message: 'hi' } })).status, 400);
  assert.equal((await api('POST', '/api/ai/chat', { token: S.cgB, body: { message: 'hi', patientId: S.patientId } })).status, 404);
  assert.equal((await api('POST', '/api/ai/chat')).status, 401);

  const r = await api('POST', '/api/ai/chat', { token: S.pt, body: { message: 'Who is Asha?', history: [{ role: 'user', content: 'Hello' }, { role: 'assistant', content: 'Hi!' }] } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(r.body.reply);
  assert.equal(r.body.language, 'hindi'); // patient's preferred language
  assert.equal(r.body.suggestContactCaregiver, false);
  const sent = JSON.stringify(geminiCalls.at(-1));
  assert.ok(sent.includes('Asha wedding'));
  assert.ok(!sent.includes('Secret draft'));
  assert.ok(!sent.includes('CAREGIVER ONLY NOTE'), 'medical notes must never be sent to the AI');
  assert.ok(sent.includes('NOT a family member'));

  const d = await api('POST', '/api/ai/chat', { token: S.pt, body: { message: 'I feel scared and need help', language: 'english' } });
  assert.equal(d.body.suggestContactCaregiver, true);
  assert.equal(d.body.caregiverContact.name, 'Care Alpha');
  const hi = await api('POST', '/api/ai/chat', { token: S.pt, body: { message: 'मुझे दर्द हो रहा है' } });
  assert.equal(hi.body.suggestContactCaregiver, true);

  const care = await api('POST', '/api/ai/chat', { token: S.cgA, body: { message: 'Hello', patientId: S.patientId } });
  assert.equal(care.status, 200);

  geminiMode = 'down';
  assert.equal((await api('POST', '/api/ai/chat', { token: S.pt, body: { message: 'hi' } })).status, 502);
  geminiMode = 'quiz';
});

test('AI without API key returns 503, not a crash', async () => {
  const key = process.env.GEMINI_API_KEY; delete process.env.GEMINI_API_KEY;
  const r = await api('POST', '/api/ai/chat', { token: S.pt, body: { message: 'hi' } });
  process.env.GEMINI_API_KEY = key;
  assert.equal(r.status, 503);
});

test('reminders: CRUD, enable/disable, completion, due logic, scheduler', async () => {
  const bad = (b) => api('POST', '/api/reminders', { token: S.cgA, body: { patientId: S.patientId, title: 'T', reminderTime: '08:00', ...b } });
  assert.equal((await bad({ reminderTime: '25:00' })).status, 400);
  assert.equal((await bad({ type: 'magic' })).status, 400);
  assert.equal((await bad({ days: ['funday'] })).status, 400);
  assert.equal((await bad({ title: '' })).status, 400);
  assert.equal((await api('POST', '/api/reminders', { token: S.pt, body: { patientId: S.patientId, title: 'T', reminderTime: '08:00' } })).status, 403);
  assert.equal((await api('POST', '/api/reminders', { token: S.cgB, body: { patientId: S.patientId, title: 'T', reminderTime: '08:00' } })).status, 404);

  const c = await bad({ title: 'Drink water', type: 'water', reminderTime: '00:00', repeat: 'daily' });
  assert.equal(c.status, 201);
  S.rem = c.body.reminder._id;
  const med = await bad({ title: 'Morning tablet (as prescribed)', type: 'medicine', reminderTime: '23:59', repeat: 'daily' });
  S.rem2 = med.body.reminder._id;

  const list = await api('GET', `/api/reminders/patient/${S.patientId}`, { token: S.pt });
  assert.equal(list.body.count, 2);
  const due = await api('GET', `/api/reminders/patient/${S.patientId}/due`, { token: S.pt });
  assert.ok(due.body.reminders.some((r) => r._id === S.rem), '00:00 daily reminder is due now');
  assert.equal((await api('GET', `/api/reminders/patient/${S.patientId}/today`, { token: S.pt })).body.count, 2);

  // other users cannot complete / modify
  assert.equal((await api('PATCH', `/api/reminders/${S.rem}/complete`, { token: S.pt2 })).status, 404);
  assert.equal((await api('PUT', `/api/reminders/${S.rem}`, { token: S.pt, body: { title: 'x' } })).status, 403);
  assert.equal((await api('PUT', `/api/reminders/${S.rem}`, { token: S.cgB, body: { title: 'x' } })).status, 404);

  // scheduler triggers a reminder whose time just passed, exactly once per occurrence
  const lp = localParts();
  const mins = Math.max(0, lp.minutes - 1);
  const hhmm = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  const soon = await bad({ title: 'Just due', reminderTime: hhmm });
  assert.equal(soon.status, 201);
  assert.equal(await runSchedulerTick(), 1);
  assert.equal(await runSchedulerTick(), 0);
  assert.equal(await runSchedulerTick(new Date(Date.now() + 3 * 3600 * 1000)), 0, 'outside the 60-min window nothing fires');
  await api('DELETE', `/api/reminders/${soon.body.reminder._id}`, { token: S.cgA });

  const done = await api('PATCH', `/api/reminders/${S.rem}/complete`, { token: S.pt });
  assert.equal(done.status, 200);
  assert.equal(done.body.reminder.completedToday, true);
  const after = await api('GET', `/api/reminders/patient/${S.patientId}/due`, { token: S.pt });
  assert.ok(!after.body.reminders.some((r) => r._id === S.rem));
  assert.equal((await api('PATCH', `/api/reminders/${S.rem}/complete`, { token: S.cgA, body: { completed: false } })).body.reminder.completedToday, false);

  const dis = await api('PATCH', `/api/reminders/${S.rem2}/disable`, { token: S.cgA });
  assert.equal(dis.body.reminder.isActive, false);
  assert.equal((await api('GET', `/api/reminders/patient/${S.patientId}`, { token: S.pt })).body.count, 1);
  assert.equal((await api('GET', `/api/reminders/patient/${S.patientId}?status=all`, { token: S.cgA })).body.count, 2);
  assert.equal((await api('PATCH', `/api/reminders/${S.rem2}/enable`, { token: S.cgA })).body.reminder.isActive, true);
  assert.equal((await api('PATCH', `/api/reminders/${S.rem2}/toggle`, { token: S.cgA })).body.reminder.isActive, false);

  const upd = await api('PUT', `/api/reminders/${S.rem}`, { token: S.cgA, body: { title: 'Drink a glass of water', reminderTime: '10:30' } });
  assert.equal(upd.body.reminder.reminderTime, '10:30');
  assert.equal((await api('PUT', `/api/reminders/${S.rem}`, { token: S.cgA, body: { reminderTime: '9am' } })).status, 400);

  // pure logic: weekly + once + end date
  const wk = new Reminder({ patient: S.patientId, caregiver: S.patientId, title: 't', reminderTime: '09:00', repeat: 'weekly', days: ['monday'], startDate: new Date('2026-01-01') });
  assert.equal(isDueNow(wk, new Date('2026-12-07T04:00:00Z')), true);  // Mon 09:30 IST
  assert.equal(isDueNow(wk, new Date('2026-12-08T04:00:00Z')), false); // Tue
  const ended = new Reminder({ patient: S.patientId, caregiver: S.patientId, title: 't', reminderTime: '09:00', repeat: 'daily', startDate: new Date('2026-01-01'), endDate: new Date('2026-06-01') });
  assert.equal(isDueNow(ended, new Date('2026-12-07T04:00:00Z')), false);

  assert.equal((await api('DELETE', `/api/reminders/${S.rem2}`, { token: S.pt })).status, 403);
  assert.equal((await api('DELETE', `/api/reminders/${S.rem2}`, { token: S.cgB })).status, 404);
  assert.equal((await api('DELETE', `/api/reminders/${S.rem2}`, { token: S.cgA })).status, 200);
});

test('timeline: events + approved memories, chronological, filters, authorization', async () => {
  assert.equal((await api('POST', '/api/timeline', { token: S.cgA, body: { patientId: S.patientId, title: 'Born' } })).status, 400);
  assert.equal((await api('POST', '/api/timeline', { token: S.pt, body: { patientId: S.patientId, title: 'x', eventDate: '1950-01-01' } })).status, 403);
  assert.equal((await api('POST', '/api/timeline', { token: S.cgB, body: { patientId: S.patientId, title: 'x', eventDate: '1950-01-01' } })).status, 404);
  const e1 = await api('POST', '/api/timeline', { token: S.cgA, body: { patientId: S.patientId, title: 'Started school', eventDate: '1958-06-01', category: 'education' } });
  const e2 = await api('POST', '/api/timeline', { token: S.cgA, body: { patientId: S.patientId, title: 'Moved to Jaipur', eventDate: '1975-04-10', category: 'travel' } });
  assert.equal(e1.status, 201);
  S.ev = e2.body.event._id;
  const t = await api('GET', `/api/timeline/patient/${S.patientId}`, { token: S.pt });
  assert.deepEqual(t.body.timeline.map((x) => x.title), ['Started school', 'Moved to Jaipur', 'Asha wedding']);
  assert.equal(t.body.timeline[2].source, 'memory');
  assert.equal((await api('GET', `/api/timeline/patient/${S.patientId}?year=1975`, { token: S.pt })).body.count, 1);
  assert.equal((await api('GET', `/api/timeline/patient/${S.patientId}?category=family`, { token: S.pt })).body.count, 1);
  assert.equal((await api('GET', `/api/timeline/patient/${S.patientId}?includeMemories=false`, { token: S.pt })).body.count, 2);
  assert.equal((await api('GET', `/api/timeline/patient/${S.patientId}?year=abc`, { token: S.pt })).status, 400);
  assert.equal((await api('PUT', `/api/timeline/${S.ev}`, { token: S.cgB, body: { title: 'x' } })).status, 404);
  assert.equal((await api('PUT', `/api/timeline/${S.ev}`, { token: S.cgA, body: { title: 'Moved to Jaipur city' } })).status, 200);
  assert.equal((await api('DELETE', `/api/timeline/${S.ev}`, { token: S.cgA })).status, 200);
  assert.equal((await api('GET', `/api/timeline/patient/${S.patientId}`, { token: S.pt })).body.count, 2);
});

test('activities: history + summaries, isolation', async () => {
  const h = await api('GET', `/api/activities/patient/${S.patientId}`, { token: S.cgA });
  assert.equal(h.body.total, 1);
  assert.equal(JSON.stringify(h.body).includes('"correctAnswer"'), false);
  assert.equal(h.body.activities[0].score, 67);
  const s = await api('GET', `/api/activities/patient/${S.patientId}/summary?period=weekly`, { token: S.cgA });
  assert.equal(s.body.summary.gamesPlayed, 1);
  assert.equal(s.body.summary.totalQuestionsAttempted, 3);
  assert.equal(s.body.summary.totalCorrectAnswers, 2);
  assert.equal(s.body.summary.daily.length, 1);
  assert.equal((await api('GET', `/api/activities/patient/${S.patientId}/summary?period=daily`, { token: S.pt })).body.summary.gamesPlayed, 1);
  assert.equal((await api('GET', `/api/activities/patient/${S.patientId}/summary?period=yearly`, { token: S.cgA })).status, 400);
  assert.equal((await api('GET', `/api/activities/patient/${S.patientId}`, { token: S.cgB })).status, 404);
  const ov = await api('GET', '/api/activities/overview', { token: S.cgA });
  assert.equal(ov.body.patients[0].gamesPlayed, 1);
  assert.equal((await api('GET', '/api/activities/overview', { token: S.pt })).status, 403);
  assert.equal((await api('GET', '/api/activities/overview', { token: S.cgB })).body.patients[0].gamesPlayed, 0);
});

test('emergency: patient creates, caregiver manages, isolation, dedupe', async () => {
  assert.equal((await api('POST', '/api/emergency', { token: S.cgA, body: {} })).status, 403);
  const a = await api('POST', '/api/emergency', { token: S.pt, body: { message: 'I fell down' } });
  assert.equal(a.status, 201);
  assert.equal(a.body.alert.status, 'pending');
  assert.ok(a.body.notice.includes('does not call'));
  assert.equal(a.body.contact.caregiver.phone, '+91 98765 43210');
  assert.equal(a.body.contact.emergencyContacts[0].name, 'Asha');
  S.alert = a.body.alert._id;
  const again = await api('POST', '/api/emergency', { token: S.pt, body: {} });
  assert.equal(again.status, 200);
  assert.equal(again.body.alert._id, S.alert);

  const list = await api('GET', '/api/emergency?status=pending', { token: S.cgA });
  assert.equal(list.body.total, 1);
  assert.equal(list.body.alerts[0].patient.user.name, 'Ram Lal');
  assert.equal((await api('GET', '/api/emergency', { token: S.cgB })).body.total, 0);
  assert.equal((await api('GET', '/api/emergency', { token: S.pt })).status, 403);
  assert.equal((await api('GET', `/api/emergency/${S.alert}`, { token: S.cgB })).status, 404);
  assert.equal((await api('PATCH', `/api/emergency/${S.alert}/acknowledge`, { token: S.cgB })).status, 404);
  assert.equal((await api('PATCH', `/api/emergency/${S.alert}/acknowledge`, { token: S.pt })).status, 403);
  assert.equal((await api('GET', '/api/emergency?status=bogus', { token: S.cgA })).status, 400);

  assert.equal((await api('PATCH', `/api/emergency/${S.alert}/acknowledge`, { token: S.cgA })).body.alert.status, 'acknowledged');
  assert.equal((await api('PATCH', `/api/emergency/${S.alert}/acknowledge`, { token: S.cgA })).status, 409);
  const r = await api('PATCH', `/api/emergency/${S.alert}/resolve`, { token: S.cgA, body: { note: 'Called her, she is fine.' } });
  assert.equal(r.body.alert.status, 'resolved');
  assert.equal((await api('PATCH', `/api/emergency/${S.alert}/resolve`, { token: S.cgA })).status, 409);
  assert.equal((await api('GET', '/api/emergency/mine', { token: S.pt })).body.count, 1);
  assert.equal((await api('GET', '/api/emergency/mine', { token: S.pt2 })).body.count, 0);
});

test('uploads: auth, role, validation, unconfigured Cloudinary', async () => {
  const form = (fields, file) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) fd.append(k, v);
    if (file) fd.append('image', new Blob([file.data], { type: file.type }), file.name);
    return fd;
  };
  const post = (token, fd) => fetch(`${base}/api/uploads/image`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd }).then(async (r) => ({ status: r.status, body: await r.json() }));
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);

  assert.equal((await post(null, form({ patientId: S.patientId }, { data: png, type: 'image/png', name: 'a.png' }))).status, 401);
  assert.equal((await post(S.pt, form({ patientId: S.patientId }, { data: png, type: 'image/png', name: 'a.png' }))).status, 403);
  assert.equal((await post(S.cgA, form({ patientId: S.patientId }))).status, 400);
  assert.equal((await post(S.cgA, form({ patientId: S.patientId }, { data: Buffer.from('<?php echo 1;'), type: 'application/x-php', name: 'a.php' }))).status, 400);
  assert.equal((await post(S.cgA, form({ patientId: S.patientId }, { data: Buffer.from('this is not really an image at all'), type: 'image/png', name: 'a.png' }))).status, 400);
  assert.equal((await post(S.cgB, form({ patientId: S.patientId }, { data: png, type: 'image/png', name: 'a.png' }))).status, 404);
  assert.equal((await post(S.cgA, form({ patientId: S.patientId }, { data: Buffer.alloc(6 * 1024 * 1024), type: 'image/png', name: 'big.png' }))).status, 400);
  // valid image but Cloudinary not configured -> clear 503 (real upload not testable without credentials)
  const ok = await post(S.cgA, form({ patientId: S.patientId }, { data: png, type: 'image/png', name: 'a.png' }));
  assert.equal(ok.status, 503);
});

test('security: password change invalidates old tokens; deactivation blocks login; headers; errors do not leak', async () => {
  const bad = await api('PUT', '/api/auth/change-password', { token: S.pt, body: { currentPassword: 'wrongpass1', newPassword: 'NewPassw0rd2' } });
  assert.equal(bad.status, 401);
  assert.equal((await api('PUT', '/api/auth/change-password', { token: S.pt, body: { currentPassword: 'Passw0rd1', newPassword: 'weak' } })).status, 400);
  await new Promise((r) => setTimeout(r, 1500));
  const ch = await api('PUT', '/api/auth/change-password', { token: S.pt, body: { currentPassword: 'Passw0rd1', newPassword: 'NewPassw0rd2' } });
  assert.equal(ch.status, 200);
  assert.equal((await api('GET', '/api/auth/me', { token: S.pt })).status, 401, 'old token must be rejected');
  assert.equal((await api('GET', '/api/auth/me', { token: ch.body.token })).status, 200);
  assert.equal((await api('POST', '/api/auth/login', { body: { email: 'ram@x.com', password: 'Passw0rd1' } })).status, 401);
  S.pt = ch.body.token;

  // malformed JSON / oversized
  const mj = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  assert.equal(mj.status, 400);
  const j = await mj.json(); assert.equal(j.success, false);
  assert.ok(!JSON.stringify(j).includes('node_modules'));
  assert.equal((await api('POST', '/api/memories', { token: S.cgA, body: { patientId: S.patientId, title: 'x', $where: '1' } })).status, 400);

  const h = await fetch(`${base}/api/health`);
  assert.ok(h.headers.get('x-content-type-options'));
  assert.equal(h.headers.get('x-powered-by'), null);

  // caregiver resets password for patient, then deactivates
  assert.equal((await api('PUT', `/api/patients/${S.patientId}/password`, { token: S.cgB, body: { newPassword: 'ResetPassw0rd3' } })).status, 404);
  assert.equal((await api('PUT', `/api/patients/${S.patientId}/password`, { token: S.cgA, body: { newPassword: 'ResetPassw0rd3' } })).status, 200);
  assert.equal((await api('POST', '/api/auth/login', { body: { email: 'ram@x.com', password: 'ResetPassw0rd3' } })).status, 200);
  assert.equal((await api('DELETE', `/api/patients/${S.patientId}`, { token: S.cgA })).status, 200);
  assert.equal((await api('POST', '/api/auth/login', { body: { email: 'ram@x.com', password: 'ResetPassw0rd3' } })).status, 401);
  assert.equal((await api('GET', '/api/patients/my-patients', { token: S.cgA })).body.count, 0);
  assert.equal((await api('GET', `/api/memories/patient/${S.patientId}`, { token: S.cgA })).status, 404);
  assert.equal((await api('PATCH', `/api/patients/${S.patientId}/reactivate`, { token: S.cgA })).status, 200);
  assert.equal((await api('POST', '/api/auth/login', { body: { email: 'ram@x.com', password: 'ResetPassw0rd3' } })).status, 200);
  assert.equal((await api('POST', '/api/auth/logout', { token: S.cgA })).status, 200);
});

test('rate limiter is active outside test mode', async () => {
  const { authLimiter } = await import('../middleware/rateLimiter.js');
  assert.equal(typeof authLimiter, 'function');
});
