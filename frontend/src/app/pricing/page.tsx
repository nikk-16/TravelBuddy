'use client'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Check, ArrowLeft, Sparkles } from 'lucide-react'

const features = [
  'AI trip planning',
  'Live flight search (Skyscanner)',
  'Hotel search (Booking.com)',
  'Day-by-day itinerary',
  'Restaurant recommendations',
  'Budget estimator',
  'PDF download',
  'Save itineraries',
]

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-sand-50">
      <div className="max-w-2xl mx-auto px-5 sm:px-6 py-20">
        <Link
          href="/plan"
          className="inline-flex items-center gap-1.5 text-amber-700 hover:text-amber-900 transition-colors text-sm mb-10 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Back to Planning
        </Link>

        <div className="text-center mb-10">
          <h1 className="text-gray-900 font-bold text-3xl sm:text-4xl mb-3">
            Everything is <span className="text-ember-500">free</span>
          </h1>
          <p className="text-gray-500 text-base">
            No subscriptions, no paywalls. Sign up and plan your trip.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border-2 border-amber-200 rounded-2xl p-8 shadow-warm-glow"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-ember-500 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-gray-900 font-bold text-lg">Free — Forever</p>
              <p className="text-gray-400 text-sm">All features included</p>
            </div>
            <span className="ml-auto text-4xl font-bold text-gray-900">₹0</span>
          </div>

          <ul className="space-y-3 mb-8">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-3 text-gray-700 text-sm">
                <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                {f}
              </li>
            ))}
          </ul>

          <Link
            href="/plan"
            className="block w-full text-center py-3 rounded-xl btn-warm font-semibold text-sm"
          >
            Start Planning
          </Link>
        </motion.div>
      </div>
    </div>
  )
}
