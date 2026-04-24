'use client'

import { motion, AnimatePresence } from 'framer-motion'
import type { AgentStatus } from '@/lib/types'

const AGENT_CONFIG: Record<string, { emoji: string; label: string }> = {
  FlightAgent:      { emoji: '✈️', label: 'Flights'      },
  HotelAgent:       { emoji: '🏨', label: 'Hotels'       },
  AttractionsAgent: { emoji: '🎡', label: 'Attractions'  },
  RestaurantAgent:  { emoji: '🍽️', label: 'Restaurants'  },
  ItineraryAgent:   { emoji: '📅', label: 'Itinerary'    },
  BudgetAgent:      { emoji: '💰', label: 'Budget'       },
}

function chipClass(status: AgentStatus['status']): string {
  switch (status) {
    case 'running':
      return 'bg-blue-50 border border-blue-200'
    case 'complete':
      return 'bg-emerald-50 border border-emerald-200'
    case 'error':
      return 'bg-red-50 border border-red-200'
    default:
      return 'bg-gray-100'
  }
}

function labelColor(status: AgentStatus['status']): string {
  switch (status) {
    case 'running':  return 'text-blue-600'
    case 'complete': return 'text-emerald-600'
    case 'error':    return 'text-red-600'
    default:         return 'text-gray-700'
  }
}

export function AgentStatusBar({ statuses }: { statuses: AgentStatus[] }) {
  const running = statuses.filter(s => s.status === 'running').length
  const complete = statuses.filter(s => s.status === 'complete').length
  const total = statuses.length
  const progress = total > 0 ? (complete / total) * 100 : 0

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {running > 0 && (
            <motion.div
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-blue-500"
            />
          )}
          <p className="text-gray-700 font-semibold text-sm">
            {running > 0
              ? `${running} agent${running > 1 ? 's' : ''} working…`
              : complete === total
              ? 'All done!'
              : 'Starting agents…'}
          </p>
        </div>
        <p className="text-gray-400 text-xs tabular-nums">{complete}/{total}</p>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-blue-600 rounded-full"
          initial={{ width: '0%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>

      {/* Agent chips */}
      <div className="flex flex-wrap gap-2">
        <AnimatePresence>
          {statuses.map((agent) => {
            const config = AGENT_CONFIG[agent.name] || { emoji: '🤖', label: agent.name }
            return (
              <motion.div
                key={agent.name}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 transition-all ${chipClass(agent.status)}`}
              >
                {agent.status === 'running' ? (
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="text-xs"
                  >
                    ⚡
                  </motion.span>
                ) : (
                  <span className="text-xs">{config.emoji}</span>
                )}
                <span className={`text-xs font-medium ${labelColor(agent.status)}`}>
                  {config.label}
                </span>
                {agent.status === 'complete' && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring' }}
                    className="text-emerald-600 text-xs"
                  >
                    ✓
                  </motion.span>
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
