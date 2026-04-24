'use client'

import { motion } from 'framer-motion'
import { Plane, Hotel, Ticket, Utensils, Package } from 'lucide-react'
import type { BudgetEstimate } from '@/lib/types'

interface BudgetSummaryProps {
  budget: BudgetEstimate
}

const CATEGORIES = [
  { key: 'transport_total',      label: 'Flights',        icon: <Plane className="w-4 h-4" />,    color: 'bg-blue-50 text-blue-600 border-blue-200' },
  { key: 'accommodation_total',  label: 'Hotels',         icon: <Hotel className="w-4 h-4" />,    color: 'bg-purple-50 text-purple-600 border-purple-200' },
  { key: 'activities_total',     label: 'Activities',     icon: <Ticket className="w-4 h-4" />,   color: 'bg-orange-50 text-orange-600 border-orange-200' },
  { key: 'food_total',           label: 'Food & Dining',  icon: <Utensils className="w-4 h-4" />, color: 'bg-green-50 text-green-600 border-green-200' },
  { key: 'misc_total',           label: 'Miscellaneous',  icon: <Package className="w-4 h-4" />,  color: 'bg-gray-50 text-gray-600 border-gray-200' },
] as const

function fmt(amount: number, currency: string) {
  if (amount === 0) return '—'
  if (currency === 'INR') return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
  if (currency === 'USD') return `$${amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
  if (currency === 'EUR') return `€${amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
  return `${currency} ${amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
}

export function BudgetSummary({ budget }: BudgetSummaryProps) {
  const grandTotal = budget.grand_total || 0
  const currency = budget.currency || 'INR'

  return (
    <div className="space-y-4">
      {/* Grand total hero */}
      <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-2xl p-5 text-white">
        <p className="text-orange-100 text-xs font-medium uppercase tracking-wider mb-1">Estimated Total</p>
        <p className="text-4xl font-black">{fmt(grandTotal, currency)}</p>
        {budget.per_person_total > 0 && (
          <p className="text-orange-100 text-sm mt-1">
            {fmt(budget.per_person_total, currency)} per person
          </p>
        )}
      </div>

      {/* Category breakdown */}
      <div className="space-y-2">
        {CATEGORIES.map(({ key, label, icon, color }, i) => {
          const amount = budget[key as keyof BudgetEstimate] as number
          if (!amount || amount === 0) return null
          const pct = grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0

          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="flex items-center gap-3"
            >
              <div className={`w-8 h-8 rounded-xl border flex items-center justify-center flex-shrink-0 ${color}`}>
                {icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-gray-700 text-sm font-medium">{label}</span>
                  <span className="text-gray-900 text-sm font-bold">{fmt(amount, currency)}</span>
                </div>
                <div className="w-full h-1.5 bg-amber-50 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ delay: i * 0.06 + 0.2, duration: 0.5, ease: 'easeOut' }}
                    className="h-full bg-orange-400 rounded-full"
                  />
                </div>
              </div>
              <span className="text-gray-400 text-xs w-8 text-right flex-shrink-0">{pct}%</span>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
