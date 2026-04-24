'use client'

import { motion } from 'framer-motion'
import { format, parseISO, differenceInMinutes } from 'date-fns'
import { Plane, Clock, ExternalLink, Briefcase } from 'lucide-react'
import type { FlightOffer } from '@/lib/types'

interface FlightCardProps {
  flight: FlightOffer
  index?: number
}

function formatTime(iso: string) {
  try { return format(parseISO(iso), 'HH:mm') } catch { return iso }
}
function formatDate(iso: string) {
  try { return format(parseISO(iso), 'dd MMM') } catch { return '' }
}
function formatDuration(mins: number) {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${h}h${m > 0 ? ` ${m}m` : ''}`
}
function getDuration(dep: string, arr: string) {
  try { return Math.max(differenceInMinutes(parseISO(arr), parseISO(dep)), 0) } catch { return 0 }
}

const AIRLINE_INITIALS: Record<string, string> = {
  'Air India': 'AI', 'IndiGo': '6E', 'SpiceJet': 'SG',
  'Vistara': 'UK', 'Akasa Air': 'QP', 'AirAsia India': 'I5',
  'Emirates': 'EK', 'Qatar Airways': 'QR', 'Lufthansa': 'LH',
  'British Airways': 'BA', 'IndiGo Airlines': '6E',
}

export function FlightCard({ flight, index = 0 }: FlightCardProps) {
  const durationMins = flight.duration_minutes > 0
    ? flight.duration_minutes
    : getDuration(flight.departure_datetime, flight.arrival_datetime)

  const initials = AIRLINE_INITIALS[flight.airline]
    ?? flight.airline_code
    ?? flight.airline.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()

  const isDirect = flight.stops === 0

  const priceFormatted = flight.currency === 'INR'
    ? `₹${flight.price.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
    : `${flight.currency} ${flight.price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.08, duration: 0.4, ease: [0.21, 1.11, 0.81, 0.99] }}
      className="bg-white border border-amber-100 rounded-2xl p-5 hover:shadow-amber-glow transition-shadow duration-300 cursor-default"
    >
      {/* Airline row */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center">
            <span className="text-orange-700 font-black text-xs">{initials}</span>
          </div>
          <div>
            <p className="text-gray-900 font-semibold text-sm leading-tight">{flight.airline}</p>
            <p className="text-gray-400 text-xs font-mono mt-0.5">{flight.flight_number}</p>
          </div>
        </div>
        <div className="text-right">
          <motion.p
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.08 + 0.2, type: 'spring' }}
            className="text-2xl sm:text-3xl font-black text-orange-500"
          >
            {priceFormatted}
          </motion.p>
          <p className="text-gray-400 text-xs mt-0.5">per person</p>
        </div>
      </div>

      {/* Route visualization */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex-shrink-0 text-center w-20">
          <p className="text-gray-900 font-bold text-xl tabular-nums">{formatTime(flight.departure_datetime)}</p>
          <p className="text-gray-400 text-xs mt-0.5">{formatDate(flight.departure_datetime)}</p>
          <p className="text-orange-500 font-semibold text-sm mt-1">{flight.origin}</p>
        </div>

        <div className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 text-gray-400 text-xs">
            <Clock className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{formatDuration(durationMins)}</span>
          </div>
          <div className="w-full flex items-center gap-1.5">
            <div className="flex-1 h-px bg-amber-100" />
            <motion.div
              animate={{ x: [0, 4, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-6 h-6 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center"
            >
              <Plane className="w-3 h-3 text-orange-500" />
            </motion.div>
            <div className="flex-1 h-px bg-amber-100" />
          </div>
          <div className="flex items-center gap-1">
            {isDirect ? (
              <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs px-2 py-0.5 font-medium">
                Non-stop
              </span>
            ) : (
              <span className="bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-xs px-2 py-0.5 font-medium">
                {flight.stops === 1 ? '1 stop' : `${flight.stops} stops`}
              </span>
            )}
          </div>
        </div>

        <div className="flex-shrink-0 text-center w-20">
          <p className="text-gray-900 font-bold text-xl tabular-nums">{formatTime(flight.arrival_datetime)}</p>
          <p className="text-gray-400 text-xs mt-0.5">{formatDate(flight.arrival_datetime)}</p>
          <p className="text-orange-500 font-semibold text-sm mt-1">{flight.destination}</p>
        </div>
      </div>

      {/* Footer row */}
      <div className="flex items-center justify-between pt-4 border-t border-amber-50">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-gray-400 text-xs">
            <Briefcase className="w-3 h-3" />
            {flight.cabin_class?.replace('_', ' ') || 'Economy'}
          </span>
          {flight.baggage_included && (
            <span className="flex items-center gap-1 text-emerald-600 text-xs font-medium">
              <span className="text-[10px]">✓</span> Bag incl.
            </span>
          )}
        </div>

        {flight.booking_url ? (
          <motion.a
            href={flight.booking_url}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
          >
            Book Now <ExternalLink className="w-3 h-3" />
          </motion.a>
        ) : (
          <span className="text-gray-400 text-xs px-4 py-2.5">Search online</span>
        )}
      </div>
    </motion.div>
  )
}
