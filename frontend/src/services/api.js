import axios from 'axios'

// The only place the backend URL is read. Configure it with VITE_API_URL (see .env.example).
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const TOKEN_KEY = 'ss_token'
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

const api = axios.create({ baseURL: API_URL, timeout: 30000 })

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || ''
    // An expired/invalid token: drop it and tell AuthContext to log the user out.
    if (error.response?.status === 401 && tokenStore.get() && !url.includes('/auth/login')) {
      tokenStore.clear()
      window.dispatchEvent(new Event('ss:unauthorized'))
    }
    return Promise.reject(error)
  },
)

// Turns any axios error into a message for the screen. `t` is the translate function.
export function errorMessage(error, t) {
  const serverMessage = error?.response?.data?.message
  if (serverMessage) return serverMessage
  if (!error?.response) return t('err.network')
  return t('err.generic')
}

export default api
