import axios, { AxiosError } from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('tb_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('tb_token')
      window.location.href = '/auth/login'
    }
    return Promise.reject(error)
  }
)

export const authApi = {
  register: (email: string, password: string, fullName?: string) =>
    apiClient.post('/api/v1/auth/register', { email, password, fullName }),
  login: (email: string, password: string) =>
    apiClient.post<{ token: string; userId: string; email: string }>('/api/v1/auth/login', { email, password }),
}

export const userApi = {
  getProfile: () => apiClient.get('/api/v1/users/me'),
  updateProfile: (fullName: string) => apiClient.patch('/api/v1/users/me', { fullName }),
}

export const tripApi = {
  create: (data: {
    origin: string
    destination: string
    departureDate: string
    returnDate?: string
    budgetTotal?: number
    currency: string
    partySize: number
    title?: string
  }) => apiClient.post('/api/v1/trips', data),
  getAll: () => apiClient.get('/api/v1/trips'),
  getById: (id: string) => apiClient.get(`/api/v1/trips/${id}`),
}

export const planApi = {
  start: (tripId: string) =>
    apiClient.post<{ sessionId: string; tripId: string }>('/api/v1/plan/start', { tripId }),
}

export const subscriptionApi = {
  createOrder: (plan: 'MONTHLY' | 'YEARLY') =>
    apiClient.post<{
      orderId: string
      keyId: string
      amountInr: number
      currency: string
      plan: string
      userEmail: string
    }>('/api/v1/subscriptions/order', { plan }),
  verifyPayment: (data: {
    razorpayOrderId: string
    razorpayPaymentId: string
    razorpaySignature: string
    plan: string
  }) => apiClient.post('/api/v1/subscriptions/verify', data),
  getStatus: () =>
    apiClient.get<{
      tier: string
      status: string
      expiry: string | null
      active: boolean
      plan: string | null
      nextRenewal: string | null
    }>('/api/v1/subscriptions/status'),
}

export const itineraryApi = {
  downloadPdf: async (tripId: string): Promise<void> => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('tb_token') : null
    const response = await fetch(`${API_URL}/api/v1/itineraries/${tripId}/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'PDF download failed' }))
      throw new Error(error.message || 'PDF download failed')
    }
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `TravelBuddy-Itinerary-${tripId}.pdf`
    a.click()
    URL.revokeObjectURL(url)
  },
}

export const savedItineraryApi = {
  save: (tripId: string, name?: string) =>
    apiClient.post('/api/v1/saved-itineraries', { tripId, name }),
  getAll: () => apiClient.get('/api/v1/saved-itineraries'),
  delete: (id: string) => apiClient.delete(`/api/v1/saved-itineraries/${id}`),
}
