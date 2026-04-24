'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, MapPin, Utensils, Bus, BedDouble, Ticket, Clock } from 'lucide-react'
import type { ItineraryPlan, ItineraryBlock } from '@/lib/types'

interface ItinerarySummaryProps {
  itinerary: ItineraryPlan
}

const BLOCK_STYLES: Record<string, { icon: React.ReactNode; color: string }> = {
  TRANSPORT:      { icon: <Bus className="w-3 h-3" />,       color: 'bg-blue-50 text-blue-700 border-blue-200' },
  ACCOMMODATION:  { icon: <BedDouble className="w-3 h-3" />, color: 'bg-purple-50 text-purple-700 border-purple-200' },
  MEAL:           { icon: <Utensils className="w-3 h-3" />,  color: 'bg-green-50 text-green-700 border-green-200' },
  ATTRACTION:     { icon: <Ticket className="w-3 h-3" />,    color: 'bg-orange-50 text-orange-700 border-orange-200' },
  FREE:           { icon: <Clock className="w-3 h-3" />,     color: 'bg-gray-50 text-gray-600 border-gray-200' },
}

function BlockRow({ block }: { block: ItineraryBlock }) {
  const type = (block.type || 'FREE').toUpperCase()
  const style = BLOCK_STYLES[type] || BLOCK_STYLES.FREE

  return (
    <div className="flex items-start gap-3 py-2">
      {block.time && (
        <span className="text-gray-400 text-xs font-mono w-10 flex-shrink-0 pt-0.5">{block.time}</span>
      )}
      <span className={`flex-shrink-0 flex items-center gap-1 border rounded-full px-1.5 py-0.5 text-[10px] font-medium mt-0.5 ${style.color}`}>
        {style.icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-gray-900 text-sm font-medium leading-tight">{block.title}</p>
        {block.description && (
          <p className="text-gray-400 text-xs mt-0.5 leading-relaxed">{block.description}</p>
        )}
        {block.price && block.price > 0 && (
          <p className="text-orange-500 text-xs font-semibold mt-1">
            {block.currency === 'INR'
              ? `₹${block.price.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
              : `${block.currency || ''} ${block.price}`}
          </p>
        )}
      </div>
    </div>
  )
}

function DayCard({ day, defaultOpen }: { day: ItineraryPlan['days'][0]; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? false)

  return (
    <div className="border border-amber-100 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-amber-50 hover:bg-amber-100 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <span className="w-7 h-7 rounded-lg bg-orange-500 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
            {day.day_number}
          </span>
          <div>
            <p className="text-gray-900 font-semibold text-sm">{day.theme}</p>
            <p className="text-gray-400 text-xs">{day.date}</p>
          </div>
        </div>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="w-4 h-4 text-gray-400" />
        </motion.div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 py-2 divide-y divide-amber-50">
              {day.blocks.map((block, i) => (
                <BlockRow key={i} block={block} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function ItinerarySummary({ itinerary }: ItinerarySummaryProps) {
  return (
    <div className="space-y-3">
      {/* Summary + tips */}
      {itinerary.summary && (
        <p className="text-gray-500 text-sm leading-relaxed">{itinerary.summary}</p>
      )}

      {/* Day cards */}
      <div className="space-y-2">
        {itinerary.days.map((day, i) => (
          <DayCard key={day.day_number} day={day} defaultOpen={i === 0} />
        ))}
      </div>

      {/* Tips */}
      {itinerary.tips && itinerary.tips.length > 0 && (
        <div className="bg-teal-50 border border-teal-100 rounded-xl p-4">
          <p className="text-teal-800 font-semibold text-xs uppercase tracking-wider mb-2">Travel Tips</p>
          <ul className="space-y-1.5">
            {itinerary.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-teal-700 text-xs leading-relaxed">
                <span className="mt-0.5 flex-shrink-0">💡</span>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
