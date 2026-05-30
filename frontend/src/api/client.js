import axios from 'axios'

// In-memory access token — never persisted to localStorage
let _accessToken = null
let _isRefreshing = false
let _failedQueue = []

export function setAccessToken(token) { _accessToken = token }
export function clearAccessToken() { _accessToken = null }
export function getAccessToken() { return _accessToken }

function processQueue(error, token = null) {
  _failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token)
  })
  _failedQueue = []
}

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: false,
})

// Inject Authorization header on every request
client.interceptors.request.use((config) => {
  if (_accessToken) {
    config.headers.Authorization = `Bearer ${_accessToken}`
  }
  return config
})

// Silent refresh on 401 with request queue to prevent race conditions
client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config

    // Only attempt refresh on 401, and only once per request
    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error)
    }

    // Another refresh is already in progress — queue this request
    if (_isRefreshing) {
      return new Promise((resolve, reject) => {
        _failedQueue.push({ resolve, reject })
      }).then((token) => {
        original.headers.Authorization = `Bearer ${token}`
        return client(original)
      })
    }

    original._retry = true
    _isRefreshing = true

    const refreshToken = localStorage.getItem('gatk_refresh_token')
    if (!refreshToken) {
      _isRefreshing = false
      processQueue(error)
      return Promise.reject(error)
    }

    try {
      // Use raw axios (not client) to avoid triggering this interceptor again
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL}/auth/refresh`,
        { refreshToken }
      )
      const newToken = data.data.accessToken
      setAccessToken(newToken)
      processQueue(null, newToken)
      original.headers.Authorization = `Bearer ${newToken}`
      return client(original)
    } catch (refreshError) {
      processQueue(refreshError)
      clearAccessToken()
      localStorage.removeItem('gatk_refresh_token')
      window.location.href = '/login'
      return Promise.reject(refreshError)
    } finally {
      _isRefreshing = false
    }
  }
)

export default client
