'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { FlightCard } from './FlightCard'
import type { FlightOffer } from '@/lib/types'

interface FlightResultsProps {
  flights: FlightOffer[]
  isLoading: boolean
}

function FlightCardSkeleton({ index }: { index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.1 }}
      className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4"
    >
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gray-200 animate-pulse" />
          <div className="space-y-2">
            <div className="h-4 w-24 bg-gray-200 animate-pulse rounded-xl" />
            <div className="h-3 w-16 bg-gray-200 animate-pulse rounded-xl" />
          </div>
        </div>
        <div className="h-8 w-20 bg-gray-200 animate-pulse rounded-xl" />
      </div>
      <div className="flex items-center gap-4">
        <div className="space-y-1.5">
          <div className="h-6 w-12 bg-gray-200 animate-pulse rounded-xl" />
          <div className="h-3 w-10 bg-gray-200 animate-pulse rounded-xl" />
        </div>
        <div className="flex-1">
          <div className="h-3 w-full bg-gray-200 animate-pulse rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <div className="h-6 w-12 bg-gray-200 animate-pulse rounded-xl" />
          <div className="h-3 w-10 bg-gray-200 animate-pulse rounded-xl" />
        </div>
      </div>
      <div className="flex justify-between items-center pt-2 border-t border-gray-100">
        <div className="h-6 w-20 bg-gray-200 animate-pulse rounded-full" />
        <div className="h-9 w-24 bg-gray-200 animate-pulse rounded-xl" />
      </div>
    </motion.div>
  )
}

export function FlightResults({ flights, isLoading }: FlightResultsProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <FlightCardSkeleton key={i} index={i} />
        ))}
      </div>
    )
  }

  if (flights.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col items-center justify-center py-16 text-center"
      >
        <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
          <span className="text-3xl">✈️</span>
        </div>
        <p className="text-gray-700 font-semibold text-base">No flights yet</p>
        <p className="text-gray-400 text-sm mt-1.5">Fill in your trip details to search.</p>
      </motion.div>
    )
  }

  const sorted = [...flights].sort((a, b) => a.price - b.price)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-gray-500 text-xs font-medium uppercase tracking-wider">
          {sorted.length} option{sorted.length !== 1 ? 's' : ''} found
        </p>
        <p className="text-gray-400 text-xs">Sorted by price</p>
      </div>
      <AnimatePresence>
        {sorted.map((flight, index) => (
          <FlightCard key={flight.id || index} flight={flight} index={index} />
        ))}
      </AnimatePresence>
    </div>
  )
}
