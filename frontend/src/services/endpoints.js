import api from './api'

const data = (res) => res.data

export const authApi = {
  login: (body) => api.post('/auth/login', body).then(data),
  register: (body) => api.post('/auth/register', body).then(data),
  me: () => api.get('/auth/me').then(data),
  updateMe: (body) => api.put('/auth/me', body).then(data),
  changePassword: (body) => api.put('/auth/change-password', body).then(data),
  logout: () => api.post('/auth/logout').then(data),
}

export const patientApi = {
  list: () => api.get('/patients').then(data),
  create: (body) => api.post('/patients', body).then(data),
  me: () => api.get('/patients/me').then(data),
  get: (id) => api.get(`/patients/${id}`).then(data),
  update: (id, body) => api.put(`/patients/${id}`, body).then(data),
  setPassword: (id, newPassword) => api.put(`/patients/${id}/password`, { newPassword }).then(data),
  deactivate: (id) => api.delete(`/patients/${id}`).then(data),
  setMyLanguage: (preferredLanguage) => api.put('/patients/me/preferences', { preferredLanguage }).then(data),
}

export const memoryApi = {
  forPatient: (patientId, params) => api.get(`/memories/patient/${patientId}`, { params }).then(data),
  approvedForPatient: (patientId) => api.get(`/memories/patient/${patientId}/approved`).then(data),
  create: (body) => api.post('/memories', body).then(data),
  update: (id, body) => api.put(`/memories/${id}`, body).then(data),
  approve: (id) => api.patch(`/memories/${id}/approve`).then(data),
  reject: (id) => api.patch(`/memories/${id}/reject`).then(data),
  remove: (id) => api.delete(`/memories/${id}`).then(data),
}

export const reminderApi = {
  forPatient: (patientId, params) => api.get(`/reminders/patient/${patientId}`, { params }).then(data),
  today: (patientId) => api.get(`/reminders/patient/${patientId}/today`).then(data),
  create: (body) => api.post('/reminders', body).then(data),
  update: (id, body) => api.put(`/reminders/${id}`, body).then(data),
  toggle: (id) => api.patch(`/reminders/${id}/toggle`).then(data),
  complete: (id, completed) => api.patch(`/reminders/${id}/complete`, { completed }).then(data),
  remove: (id) => api.delete(`/reminders/${id}`).then(data),
}

export const timelineApi = {
  forPatient: (patientId, params) => api.get(`/timeline/patient/${patientId}`, { params }).then(data),
  create: (body) => api.post('/timeline', body).then(data),
  update: (id, body) => api.put(`/timeline/${id}`, body).then(data),
  remove: (id) => api.delete(`/timeline/${id}`).then(data),
}

export const activityApi = {
  overview: () => api.get('/activities/overview').then(data),
  history: (patientId, params) => api.get(`/activities/patient/${patientId}`, { params }).then(data),
  summary: (patientId, period) => api.get(`/activities/patient/${patientId}/summary`, { params: { period } }).then(data),
}

export const emergencyApi = {
  create: (message) => api.post('/emergency', message ? { message } : {}).then(data),
  mine: () => api.get('/emergency/mine').then(data),
  list: (params) => api.get('/emergency', { params }).then(data),
  acknowledge: (id) => api.patch(`/emergency/${id}/acknowledge`).then(data),
  resolve: (id, note) => api.patch(`/emergency/${id}/resolve`, note ? { note } : {}).then(data),
}

export const aiApi = {
  chat: (body) => api.post('/ai/chat', body).then(data),
  generateQuiz: (patientId, body) => api.post(`/ai/quiz/patient/${patientId}/generate`, body).then(data),
  submitQuiz: (sessionId, body) => api.post(`/ai/quiz/${sessionId}/submit`, body).then(data),
}

export const uploadApi = {
  image: (file, patientId) => {
    const form = new FormData()
    form.append('image', file)
    form.append('patientId', patientId)
    return api.post('/uploads/image', form).then(data)
  },
}
