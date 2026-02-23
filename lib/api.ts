import axios from 'axios'
import Cookies from 'js-cookie'

// Use Python backend (port 8005) which proxies to TypeScript backend
// Python backend handles token creation and activity tracking
const API_URL = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_PYTHON_API_URL || 'http://localhost:8005'

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor: auth token + frontend identifier (so backend does not create/store token for dashboard)
api.interceptors.request.use(
  (config) => {
    const token = Cookies.get('accessToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    // Dashboard: no token in DB, no expiry. Backend checks this header and skips createToken.
    config.headers['X-Frontend-Service'] = 'soonami-dashboard-frontend'
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const refreshToken = Cookies.get('refreshToken')
        if (refreshToken) {
          const response = await axios.post(`${API_URL}/auth/refresh`, {
            refreshToken,
          })

          const { accessToken } = response.data
          Cookies.set('accessToken', accessToken, { expires: 1 })
          
          originalRequest.headers.Authorization = `Bearer ${accessToken}`
          return api(originalRequest)
        }
      } catch (refreshError) {
        // Refresh failed - only clear tokens if we're not already at the login page
        // and if this is not already a retry
        if (originalRequest.url !== '/auth/login') {
          Cookies.remove('accessToken')
          Cookies.remove('refreshToken')
        }
      }
    }

    return Promise.reject(error)
  }
)

export default api
