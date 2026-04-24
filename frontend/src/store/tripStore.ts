import { create } from 'zustand'
import type {
  FlightOffer,
  HotelOffer,
  ItineraryPlan,
  BudgetEstimate,
  AgentStatus,
  SseEvent,
} from '@/lib/types'

const ALL_AGENTS = [
  'FlightAgent',
  'HotelAgent',
  'AttractionsAgent',
  'RestaurantAgent',
  'ItineraryAgent',
  'BudgetAgent',
]

interface TripState {
  sessionId: string | null
  tripId: string | null
  flights: FlightOffer[]
  hotels: HotelOffer[]
  itinerary: ItineraryPlan | null
  budget: BudgetEstimate | null
  agentStatuses: AgentStatus[]
  planningComplete: boolean
  planningError: string | null
  finalMessage: string | null

  setSession: (sessionId: string, tripId: string) => void
  handleSseEvent: (event: SseEvent) => void
  setPlanningComplete: () => void
  setPlanningError: (err: string) => void
  reset: () => void
}

export const useTripStore = create<TripState>((set) => ({
  sessionId: null,
  tripId: null,
  flights: [],
  hotels: [],
  itinerary: null,
  budget: null,
  agentStatuses: [],
  planningComplete: false,
  planningError: null,
  finalMessage: null,

  setSession: (sessionId, tripId) => set({ sessionId, tripId }),

  handleSseEvent: (event) =>
    set((state) => {
      switch (event.event) {
        case 'PLANNING_STARTED': {
          // Use agents list from event if provided, else default to all known agents
          const agentNames: string[] =
            Array.isArray((event.data as any)?.agents)
              ? (event.data as any).agents
              : ALL_AGENTS
          return {
            agentStatuses: agentNames.map((name) => ({ name, status: 'idle' as const })),
          }
        }

        case 'AGENT_STARTED':
          return {
            agentStatuses: state.agentStatuses.map((a) =>
              a.name === event.agent_name ? { ...a, status: 'running' as const } : a
            ),
          }

        case 'AGENT_COMPLETE': {
          const data = event.data
          const updates: Partial<TripState> = {
            agentStatuses: state.agentStatuses.map((a) =>
              a.name === event.agent_name ? { ...a, status: 'complete' as const } : a
            ),
          }

          if (event.agent_name === 'FlightAgent' && Array.isArray(data)) {
            updates.flights = data as FlightOffer[]
          } else if (event.agent_name === 'HotelAgent' && Array.isArray(data)) {
            updates.hotels = data as HotelOffer[]
          } else if (event.agent_name === 'ItineraryAgent' && data && typeof data === 'object') {
            updates.itinerary = data as ItineraryPlan
          } else if (event.agent_name === 'BudgetAgent' && data && typeof data === 'object') {
            updates.budget = data as BudgetEstimate
          }

          return updates
        }

        case 'AGENT_ERROR':
          return {
            agentStatuses: state.agentStatuses.map((a) =>
              a.name === event.agent_name ? { ...a, status: 'error' as const } : a
            ),
          }

        case 'PLANNING_COMPLETE':
          return {
            finalMessage: event.message || 'Your trip plan is ready!',
            planningComplete: true,
          }

        case 'PLANNING_ERROR':
          return { planningError: event.message || 'Planning failed.' }

        default:
          return {}
      }
    }),

  setPlanningComplete: () => set({ planningComplete: true }),
  setPlanningError: (err) => set({ planningError: err }),

  reset: () =>
    set({
      sessionId: null,
      tripId: null,
      flights: [],
      hotels: [],
      itinerary: null,
      budget: null,
      agentStatuses: [],
      planningComplete: false,
      planningError: null,
      finalMessage: null,
    }),
}))
