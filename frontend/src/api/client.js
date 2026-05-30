import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false,
})

// Request interceptor — auth header injected in M1 (AuthContext)
client.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error)
)

// Response interceptor — silent refresh + error normalization in M1
client.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
)

export default client
