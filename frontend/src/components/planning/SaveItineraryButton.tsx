'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bookmark, Check } from 'lucide-react'
import { savedItineraryApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { SignInModal } from '@/components/SignInModal'

interface SaveItineraryButtonProps {
  tripId: string
  tripName?: string
  className?: string
}

export function SaveItineraryButton({ tripId, tripName, className = '' }: SaveItineraryButtonProps) {
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showSignIn, setShowSignIn] = useState(false)
  const { token } = useAuthStore()

  const handleSave = async () => {
    setLoading(true)
    setError(null)
    try {
      await savedItineraryApi.save(tripId, tripName)
      setSaved(true)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleClick = () => {
    if (!token) {
      setShowSignIn(true)
      return
    }
    handleSave()
  }

  if (saved) {
    return (
      <motion.span
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold ${className}`}
      >
        <Check className="w-4 h-4" /> Saved!
      </motion.span>
    )
  }

  return (
    <div className={className}>
      <motion.button
        onClick={handleClick}
        disabled={loading}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed bg-ocean-600 hover:bg-ocean-700 text-white"
      >
        {loading ? (
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full inline-block"
          />
        ) : (
          <Bookmark className="w-4 h-4" />
        )}
        {loading ? 'Saving…' : 'Save Itinerary'}
      </motion.button>

      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-red-600 text-xs mt-1.5"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      <SignInModal
        isOpen={showSignIn}
        onClose={() => setShowSignIn(false)}
        onSuccess={() => { setShowSignIn(false); handleSave() }}
        message="Sign in to save your itinerary"
      />
    </div>
  )
}
