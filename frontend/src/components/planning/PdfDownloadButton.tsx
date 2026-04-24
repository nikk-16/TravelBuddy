'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Download } from 'lucide-react'
import { itineraryApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { SignInModal } from '@/components/SignInModal'

interface PdfDownloadButtonProps {
  tripId: string
  className?: string
}

export function PdfDownloadButton({ tripId, className = '' }: PdfDownloadButtonProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showSignIn, setShowSignIn] = useState(false)
  const { token } = useAuthStore()

  const handleDownload = async () => {
    setLoading(true)
    setError(null)
    try {
      await itineraryApi.downloadPdf(tripId)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Download failed'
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
    handleDownload()
  }

  return (
    <div className={className}>
      <motion.button
        onClick={handleClick}
        disabled={loading}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed bg-ember-500 hover:bg-ember-600 text-white"
      >
        {loading ? (
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full inline-block"
          />
        ) : (
          <Download className="w-4 h-4" />
        )}
        {loading ? 'Generating PDF…' : 'Download PDF'}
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
        onSuccess={() => { setShowSignIn(false); handleDownload() }}
        message="Sign in to download your itinerary as PDF"
      />
    </div>
  )
}
