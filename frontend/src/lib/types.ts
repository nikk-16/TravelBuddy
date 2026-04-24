export interface User {
  userId: string
  email: string
  token: string
}

export interface Trip {
  id: string
  userId: string
  title: string
  origin: string
  destination: string
  departureDate: string
  returnDate: string | null
  budgetTotal: number | null
  currency: string
  partySize: number
  status: string
  createdAt: string
}

// Snake_case matches Python agent JSON output directly
export interface FlightOffer {
  id: string
  airline: string
  airline_code: string
  flight_number: string
  origin: string
  destination: string
  departure_datetime: string
  arrival_datetime: string
  duration_minutes: number
  price: number
  currency: string
  cabin_class: string
  booking_url: string | null
  stops: number
  layover_airports: string[]
  baggage_included: boolean
}

export interface HotelOffer {
  id: string
  name: string
  address: string
  city: string
  star_rating: number
  price_per_night: number
  total_price: number
  currency: string
  check_in: string
  check_out: string
  room_type: string
  amenities: string[]
  booking_url: string | null
  lat: number | null
  lng: number | null
  images: string[]
  review_score: number | null
}

export interface ItineraryBlock {
  time?: string
  title: string
  description?: string
  type?: string        // TRANSPORT | ACCOMMODATION | MEAL | ATTRACTION | FREE
  price?: number
  currency?: string
  booking_url?: string | null
  duration_minutes?: number
  location?: string
}

export interface ItineraryDay {
  day_number: number
  date: string
  theme: string
  blocks: ItineraryBlock[]
}

export interface ItineraryPlan {
  total_days: number
  days: ItineraryDay[]
  total_estimated_cost: number | null
  currency: string
  summary: string
  tips: string[]
}

export interface BudgetEstimate {
  transport_total: number
  accommodation_total: number
  activities_total: number
  food_total: number
  misc_total: number
  grand_total: number
  per_person_total: number
  currency: string
  breakdown: Array<{ category: string; amount: number; notes?: string }>
}

export interface SseEvent {
  event: string
  session_id: string
  agent_name: string | null
  status: string | null
  data: unknown
  alternatives: unknown[] | null
  timestamp: string
  message: string | null
}

export interface AgentStatus {
  name: string
  status: 'idle' | 'running' | 'complete' | 'error'
}

export interface UserProfile {
  id: string
  email: string
  fullName: string
  subscriptionTier: 'FREE' | 'PAID'
  subscriptionStatus: 'NONE' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED'
  subscriptionExpiry: string | null
  canDownloadPdf: boolean
  canSaveItineraries: boolean
  createdAt: string
}

export interface SubscriptionStatus {
  tier: string
  status: string
  expiry: string | null
  active: boolean
  plan: string | null
  nextRenewal: string | null
}

export interface SavedItinerary {
  id: string
  tripId: string
  name: string
  origin: string
  destination: string
  departureDate: string
  returnDate: string | null
  accessible: boolean
  expiresAt: string | null
  createdAt: string
}
