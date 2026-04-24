'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { HotelCard } from './HotelCard'
import type { HotelOffer } from '@/lib/types'

interface HotelResultsProps {
  hotels: HotelOffer[]
  isLoading: boolean
}

function HotelCardSkeleton({ index }: { index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.1 }}
      className="bg-white border border-amber-100 rounded-2xl overflow-hidden"
    >
      <div className="h-36 bg-amber-50 animate-pulse" />
      <div className="p-4 space-y-3">
        <div className="h-4 w-3/4 bg-amber-100 animate-pulse rounded-xl" />
        <div className="h-3 w-1/2 bg-amber-100 animate-pulse rounded-xl" />
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-5 w-16 bg-amber-50 animate-pulse rounded-full" />
          ))}
        </div>
        <div className="flex justify-between items-center pt-2 border-t border-amber-50">
          <div className="h-7 w-20 bg-amber-100 animate-pulse rounded-xl" />
          <div className="h-9 w-20 bg-amber-100 animate-pulse rounded-xl" />
        </div>
      </div>
    </motion.div>
  )
}

export function HotelResults({ hotels, isLoading }: HotelResultsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[0, 1, 2].map((i) => <HotelCardSkeleton key={i} index={i} />)}
      </div>
    )
  }

  if (hotels.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col items-center justify-center py-12 text-center"
      >
        <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center mb-4">
          <span className="text-3xl">🏨</span>
        </div>
        <p className="text-gray-700 font-semibold text-base">No hotels yet</p>
        <p className="text-gray-400 text-sm mt-1.5">Fill in your trip details to search.</p>
      </motion.div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-1">
        <p className="text-gray-500 text-xs font-medium uppercase tracking-wider">
          {hotels.length} option{hotels.length !== 1 ? 's' : ''} found
        </p>
        <p className="text-gray-400 text-xs">Sorted by rating</p>
      </div>
      <AnimatePresence>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {hotels.map((hotel, index) => (
            <HotelCard key={hotel.id || index} hotel={hotel} index={index} />
          ))}
        </div>
      </AnimatePresence>
    </div>
  )
}
