'use client'

import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Globe2, CheckCircle2, AlertTriangle, Plus } from 'lucide-react'
import Link from 'next/link'
import { useAuthStore } from '@/store/authStore'
import { useTripStore } from '@/store/tripStore'
import { useAgentStream } from '@/lib/stream'
import { TripForm } from '@/components/planning/TripForm'
import { AgentStatusBar } from '@/components/planning/AgentStatusBar'
import { FlightResults } from '@/components/planning/FlightResults'
import { HotelResults } from '@/components/planning/HotelResults'
import { ItinerarySummary } from '@/components/planning/ItinerarySummary'
import { BudgetSummary } from '@/components/planning/BudgetSummary'
import { PdfDownloadButton } from '@/components/planning/PdfDownloadButton'
import { SaveItineraryButton } from '@/components/planning/SaveItineraryButton'
import type { SseEvent } from '@/lib/types'

interface PlanViewProps {
  initialDestination?: string
  initialOrigin?: string
}

function SectionCard({
  emoji,
  title,
  loading,
  loadingLabel,
  children,
  delay = 0,
}: {
  emoji: string
  title: string
  loading?: boolean
  loadingLabel?: string
  children: React.ReactNode
  delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-white border border-amber-100 rounded-2xl shadow-sm p-5"
    >
      <h2 className="text-gray-900 font-bold text-base mb-4 flex items-center gap-2">
        <span className="text-xl">{emoji}</span>
        {title}
        {loading && (
          <span className="ml-2 text-xs text-orange-400 animate-pulse">{loadingLabel ?? 'Searching…'}</span>
        )}
      </h2>
      {children}
    </motion.div>
  )
}

export function PlanView({ initialDestination, initialOrigin }: PlanViewProps) {
  const { email, token, clearAuth } = useAuthStore()
  const [showForm, setShowForm] = useState(true)

  const {
    sessionId,
    tripId,
    flights,
    hotels,
    itinerary,
    budget,
    agentStatuses,
    planningComplete,
    planningError,
    finalMessage,
    setSession,
    handleSseEvent,
    setPlanningComplete,
    setPlanningError,
    reset,
  } = useTripStore()

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { reset() }, [])

  const onEvent    = useCallback((e: SseEvent) => handleSseEvent(e), [handleSseEvent])
  const onComplete = useCallback(() => setPlanningComplete(), [setPlanningComplete])
  const onError    = useCallback((e: string) => setPlanningError(e), [setPlanningError])
  useAgentStream(sessionId, onEvent, onComplete, onError)

  const isRunning = agentStatuses.some((a) => a.status === 'running') && !planningComplete
  const hasStarted = agentStatuses.length > 0

  const flightAgentDone  = agentStatuses.find((a) => a.name === 'FlightAgent')?.status === 'complete'
  const hotelAgentDone   = agentStatuses.find((a) => a.name === 'HotelAgent')?.status === 'complete'
  const itineraryDone    = agentStatuses.find((a) => a.name === 'ItineraryAgent')?.status === 'complete'
  const budgetDone       = agentStatuses.find((a) => a.name === 'BudgetAgent')?.status === 'complete'

  const showFlights   = hasStarted
  const showHotels    = hasStarted
  const showItinerary = !!itinerary
  const showBudget    = !!budget

  const handlePlanStart = (sid: string, tid: string) => {
    reset()
    setSession(sid, tid)
    setShowForm(false)
  }

  const handleNewSearch = () => {
    reset()
    setShowForm(true)
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#FFFBF5' }}>
      {/* Nav */}
      <nav className="bg-white/80 backdrop-blur-xl border-b border-amber-100 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-sm">
              <Globe2 className="w-4 h-4 text-white" />
            </div>
            <span className="text-gray-900 font-bold text-lg">TravelBuddy</span>
          </Link>
          <div className="flex items-center gap-4">
            {token ? (
              <>
                {email && <span className="text-gray-400 text-xs hidden sm:block">{email}</span>}
                <Link href="/profile" className="text-gray-500 hover:text-gray-800 text-sm transition-colors">Profile</Link>
                <button onClick={clearAuth} className="text-gray-400 hover:text-red-500 text-xs transition-colors">Sign out</button>
              </>
            ) : (
              <Link
                href="/auth/login"
                className="text-gray-500 hover:text-gray-900 text-sm font-medium px-3 py-1.5 rounded-xl hover:bg-amber-50 transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Page title */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="font-bold text-gray-900 text-3xl sm:text-4xl">
            Plan your perfect trip
          </h1>
          <p className="text-gray-500 text-sm mt-1.5">
            AI agents search flights, hotels, attractions and build your itinerary in real time.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start">
          {/* Left panel — form */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white border border-amber-100 rounded-2xl p-6 shadow-sm sticky top-24"
            >
              <AnimatePresence mode="wait">
                {!showForm && sessionId && !planningComplete ? (
                  <motion.div
                    key="planning"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex flex-col items-center py-8 text-center"
                  >
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
                      className="w-12 h-12 rounded-full border-4 border-orange-100 border-t-orange-500 mb-5"
                    />
                    <p className="text-gray-800 font-semibold text-base">Finding the best options…</p>
                    <p className="text-gray-400 text-sm mt-1.5">Our agents are searching for you.</p>
                    <button
                      onClick={handleNewSearch}
                      className="mt-5 text-xs text-gray-500 hover:text-gray-700 font-medium transition-colors border border-amber-100 px-4 py-2 rounded-xl hover:bg-amber-50"
                    >
                      Start new search
                    </button>
                  </motion.div>
                ) : (
                  <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <h2 className="text-gray-900 font-bold text-lg mb-5">Plan your trip</h2>
                    {planningComplete && (
                      <motion.button
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onClick={handleNewSearch}
                        className="w-full mb-5 flex items-center justify-center gap-2 text-sm text-gray-600 hover:text-gray-900 border border-amber-100 hover:border-amber-200 hover:bg-amber-50 py-2.5 rounded-xl transition-all"
                      >
                        <Plus className="w-4 h-4" /> Plan another trip
                      </motion.button>
                    )}
                    <TripForm
                      onPlanStart={handlePlanStart}
                      initialDestination={initialDestination}
                      initialOrigin={initialOrigin}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Right panel — results */}
          <div className="lg:col-span-3 space-y-4">
            {/* Agent status bar */}
            <AnimatePresence>
              {agentStatuses.length > 0 && (
                <motion.div key="agents" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <AgentStatusBar statuses={agentStatuses} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error */}
            <AnimatePresence>
              {planningError && (
                <motion.div
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-800 rounded-2xl px-5 py-4 text-sm"
                >
                  <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-500" />
                  <div>
                    <p className="font-semibold">Planning failed</p>
                    <p className="text-red-600 mt-1 text-xs">{planningError}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Success banner */}
            <AnimatePresence>
              {planningComplete && finalMessage && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-start gap-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl px-5 py-4 text-sm"
                >
                  <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-500" />
                  <div>
                    <p className="font-bold">Your trip plan is ready!</p>
                    <p className="text-emerald-700 mt-1 text-xs leading-relaxed">{finalMessage}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* PDF + Save actions */}
            <AnimatePresence>
              {planningComplete && tripId && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white border border-amber-100 rounded-2xl shadow-sm p-4 flex flex-wrap items-center gap-3"
                >
                  <PdfDownloadButton tripId={tripId} />
                  <SaveItineraryButton tripId={tripId} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Flights */}
            {showFlights && (
              <SectionCard
                emoji="✈️"
                title="Flights"
                loading={isRunning && !flightAgentDone}
                loadingLabel="Searching…"
                delay={0.1}
              >
                <FlightResults flights={flights} isLoading={isRunning && flights.length === 0 && !flightAgentDone} />
              </SectionCard>
            )}

            {/* Hotels */}
            {showHotels && (
              <SectionCard
                emoji="🏨"
                title="Hotels"
                loading={isRunning && !hotelAgentDone}
                loadingLabel="Searching…"
                delay={0.15}
              >
                <HotelResults hotels={hotels} isLoading={isRunning && hotels.length === 0 && !hotelAgentDone} />
              </SectionCard>
            )}

            {/* Itinerary */}
            {showItinerary && (
              <SectionCard emoji="📅" title="Day-by-Day Itinerary" delay={0.2}>
                <ItinerarySummary itinerary={itinerary} />
              </SectionCard>
            )}

            {/* Budget */}
            {showBudget && (
              <SectionCard emoji="💰" title="Budget Breakdown" delay={0.25}>
                <BudgetSummary budget={budget} />
              </SectionCard>
            )}

            {/* Empty state */}
            {!hasStarted && !planningError && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="bg-white border border-amber-100 rounded-2xl shadow-sm p-12 flex flex-col items-center text-center"
              >
                <motion.div
                  animate={{ y: [0, -10, 0], rotate: [0, 5, -5, 0] }}
                  transition={{ duration: 4, repeat: Infinity }}
                  className="text-6xl mb-5"
                >
                  🌍
                </motion.div>
                <h3 className="text-gray-800 font-bold text-xl mb-2">Ready to explore?</h3>
                <p className="text-gray-500 text-sm max-w-xs leading-relaxed">
                  Fill in your trip details on the left and our AI agents will find flights, hotels, and build your full itinerary.
                </p>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
