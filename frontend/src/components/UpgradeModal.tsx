'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Check, Shield } from 'lucide-react'
import { subscriptionApi, userApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import type { UserProfile } from '@/lib/types'

/* ── Razorpay types ──────────────────────────────────────────────────────── */
declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => { open: () => void }
  }
}
interface RazorpayOptions {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  prefill: { email: string; name: string }
  theme: { color: string }
  handler: (r: {
    razorpay_order_id: string
    razorpay_payment_id: string
    razorpay_signature: string
  }) => void
  modal: { ondismiss: () => void }
}

interface UpgradeModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (updatedProfile: UserProfile) => void
  feature?: string
}

const loadRazorpay = (): Promise<boolean> =>
  new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true)
      return
    }
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = () => resolve(true)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })

export function UpgradeModal({ isOpen, onClose, onSuccess, feature = 'Premium Features' }: UpgradeModalProps) {
  const { token, email, profile } = useAuthStore()
  const [selectedPlan, setSelectedPlan] = useState<'YEARLY' | 'MONTHLY'>('YEARLY')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleContinue = async () => {
    if (!token) return
    setError(null)
    setLoading(true)
    try {
      const ok = await loadRazorpay()
      if (!ok) {
        setError('Payment gateway unavailable. Check your connection.')
        setLoading(false)
        return
      }
      const { data: order } = await subscriptionApi.createOrder(selectedPlan)
      const options: RazorpayOptions = {
        key: order.keyId,
        amount: Math.round(order.amountInr * 100),
        currency: 'INR',
        name: 'TravelBuddy',
        description:
          selectedPlan === 'MONTHLY'
            ? 'Pro Monthly — ₹299/month'
            : 'Pro Yearly — ₹999/year',
        order_id: order.orderId,
        prefill: { email: email || '', name: profile?.fullName || '' },
        theme: { color: '#2563eb' },
        handler: async (res) => {
          try {
            await subscriptionApi.verifyPayment({
              razorpayOrderId: res.razorpay_order_id,
              razorpayPaymentId: res.razorpay_payment_id,
              razorpaySignature: res.razorpay_signature,
              plan: selectedPlan,
            })
            const { data } = await userApi.getProfile()
            setLoading(false)
            onSuccess(data)
          } catch {
            setError('Payment verification failed. Please contact support.')
            setLoading(false)
          }
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      }
      new window.Razorpay(options).open()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Payment failed. Please try again.')
      setLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="upgrade-modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
        >
          <motion.div
            key="upgrade-modal-card"
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ duration: 0.25, ease: [0.21, 1.11, 0.81, 0.99] }}
            className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl relative"
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-gray-500" />
            </button>

            {/* Header */}
            <div className="mb-6">
              <h2 className="text-gray-900 font-bold text-2xl">
                Unlock {feature}
              </h2>
              <p className="text-gray-500 text-sm mt-1.5">
                Get unlimited access to all premium features.
              </p>
            </div>

            {/* Plan selector */}
            <div className="space-y-3 mb-6">
              {/* Yearly */}
              <button
                onClick={() => setSelectedPlan('YEARLY')}
                className={`w-full text-left p-4 rounded-2xl border-2 transition-all relative ${
                  selectedPlan === 'YEARLY'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                {/* Best value badge */}
                <span className="absolute -top-3 left-4 bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                  Best value
                </span>
                <div className="flex items-center justify-between mt-1">
                  <div>
                    <p className={`font-semibold text-sm ${selectedPlan === 'YEARLY' ? 'text-blue-900' : 'text-gray-800'}`}>
                      Yearly
                    </p>
                    <p className={`text-xs mt-0.5 ${selectedPlan === 'YEARLY' ? 'text-blue-600' : 'text-gray-500'}`}>
                      ₹83/month — save 72%
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`font-black text-xl ${selectedPlan === 'YEARLY' ? 'text-blue-700' : 'text-gray-800'}`}>
                      ₹999
                    </p>
                    <p className={`text-xs ${selectedPlan === 'YEARLY' ? 'text-blue-500' : 'text-gray-400'}`}>
                      per year
                    </p>
                  </div>
                </div>
                {selectedPlan === 'YEARLY' && (
                  <div className="absolute top-4 right-4">
                    <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  </div>
                )}
              </button>

              {/* Monthly */}
              <button
                onClick={() => setSelectedPlan('MONTHLY')}
                className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
                  selectedPlan === 'MONTHLY'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`font-semibold text-sm ${selectedPlan === 'MONTHLY' ? 'text-blue-900' : 'text-gray-800'}`}>
                      Monthly
                    </p>
                    <p className={`text-xs mt-0.5 ${selectedPlan === 'MONTHLY' ? 'text-blue-600' : 'text-gray-500'}`}>
                      Flexible — cancel anytime
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`font-black text-xl ${selectedPlan === 'MONTHLY' ? 'text-blue-700' : 'text-gray-800'}`}>
                      ₹299
                    </p>
                    <p className={`text-xs ${selectedPlan === 'MONTHLY' ? 'text-blue-500' : 'text-gray-400'}`}>
                      per month
                    </p>
                  </div>
                </div>
                {selectedPlan === 'MONTHLY' && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  </div>
                )}
              </button>
            </div>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-red-700 text-sm bg-red-50 border border-red-200 rounded-xl px-3 py-2 mb-4"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Continue button */}
            <motion.button
              onClick={handleContinue}
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3.5 rounded-2xl text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                  />
                  Processing…
                </span>
              ) : (
                `Continue with ${selectedPlan === 'YEARLY' ? 'Yearly — ₹999' : 'Monthly — ₹299'}`
              )}
            </motion.button>

            {/* Trust line */}
            <p className="flex items-center justify-center gap-1.5 text-gray-400 text-xs mt-4">
              <Shield className="w-3.5 h-3.5" />
              Secure payment via Razorpay · Cancel anytime
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
