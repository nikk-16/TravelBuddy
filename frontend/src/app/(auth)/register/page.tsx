'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Mail, Lock, ArrowRight, Globe2, Eye, EyeOff, User, CheckCircle2 } from 'lucide-react'
import { authApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

export default function RegisterPage() {
  const router = useRouter()
  const { setAuth } = useAuthStore()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const passwordStrength = (() => {
    if (password.length === 0) return null
    if (password.length < 6) return 'weak'
    if (password.length < 10) return 'medium'
    return 'strong'
  })()

  const strengthColor = {
    weak: 'text-red-400',
    medium: 'text-gold-400',
    strong: 'text-emerald-400',
  }

  const strengthBar = {
    weak: ['bg-red-500', 'bg-white/10', 'bg-white/10'],
    medium: ['bg-gold-500', 'bg-gold-500', 'bg-white/10'],
    strong: ['bg-emerald-500', 'bg-emerald-500', 'bg-emerald-500'],
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setLoading(true)
    try {
      await authApi.register(email, password, fullName || undefined)
      const { data } = await authApi.login(email, password)
      setAuth(data.token, data.userId, data.email)
      router.push('/plan')
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string; message?: string } } }
      setError(
        axiosErr?.response?.data?.error ||
          axiosErr?.response?.data?.message ||
          'Registration failed. This email may already be in use.'
      )
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-white/30 focus:outline-none focus:border-electric-500/60 transition-all text-sm'

  return (
    <div className="min-h-screen bg-space-950 flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 relative overflow-hidden p-12">
        <div className="absolute inset-0 bg-aurora" />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.25) 0%, rgba(14,165,233,0.2) 100%)' }}
        />

        {/* Floating stat cards */}
        {[
          { icon: '🌍', stat: '150+', label: 'Countries covered', delay: 0, x: '8%', y: '22%' },
          { icon: '⚡', stat: '<30s', label: 'Full itinerary generated', delay: 0.25, x: '45%', y: '48%' },
          { icon: '✈️', stat: '10k+', label: 'Trips planned this month', delay: 0.5, x: '15%', y: '68%' },
        ].map((d) => (
          <motion.div
            key={d.label}
            className="absolute glass rounded-2xl p-3.5 shadow-card"
            style={{ left: d.x, top: d.y }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: [0, -8, 0] }}
            transition={{ delay: d.delay, duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">{d.icon}</span>
              <div>
                <p className="text-white font-black text-lg leading-none">{d.stat}</p>
                <p className="text-white/40 text-xs mt-0.5">{d.label}</p>
              </div>
            </div>
          </motion.div>
        ))}

        {/* Logo */}
        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-electric-gradient flex items-center justify-center">
              <Globe2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-white font-bold text-xl font-display">TravelBuddy</span>
          </Link>
        </div>

        {/* Tagline */}
        <div className="relative z-10">
          <h2 className="font-display font-black text-white text-5xl leading-tight mb-4">
            Your next adventure<br />
            <span className="text-gradient">starts here</span>
          </h2>
          <p className="text-white/50 text-lg">Join thousands of travelers planning smarter.</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 relative">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <Link href="/" className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-xl bg-electric-gradient flex items-center justify-center">
              <Globe2 className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-bold font-display">TravelBuddy</span>
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="font-display font-black text-white text-3xl sm:text-4xl mb-2">Create account</h1>
            <p className="text-white/40 text-sm mb-8">Free forever. No credit card required.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Full name (optional) */}
              <div>
                <label className="block text-white/50 text-xs uppercase tracking-wider font-semibold mb-2">
                  Full name (optional)
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <input
                    type="text"
                    className={`${inputClass} pl-10`}
                    placeholder="Alex Smith"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-white/50 text-xs uppercase tracking-wider font-semibold mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <input
                    type="email"
                    required
                    className={`${inputClass} pl-10`}
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-white/50 text-xs uppercase tracking-wider font-semibold mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    className={`${inputClass} pl-10 pr-10`}
                    placeholder="Min. 6 characters"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {/* Password strength meter */}
                {passwordStrength && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 flex items-center gap-2"
                  >
                    <div className="flex gap-1 flex-1">
                      {(strengthBar[passwordStrength] || []).map((barColor, i) => (
                        <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300 ${barColor}`} />
                      ))}
                    </div>
                    <span className={`text-xs capitalize font-medium ${strengthColor[passwordStrength]}`}>
                      {passwordStrength}
                    </span>
                  </motion.div>
                )}
              </div>

              {/* Confirm password */}
              <div>
                <label className="block text-white/50 text-xs uppercase tracking-wider font-semibold mb-2">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    className={`${inputClass} pl-10 pr-10`}
                    placeholder="Repeat your password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                  />
                  {confirmPassword && confirmPassword === password && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring' }}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </motion.span>
                  )}
                </div>
              </div>

              {/* Error */}
              {error && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2"
                >
                  {error}
                </motion.p>
              )}

              {/* Submit */}
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-electric-gradient text-white font-bold py-4 rounded-xl shadow-glow-blue hover:shadow-[0_0_30px_rgba(14,165,233,0.5)] transition-shadow disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full inline-block"
                  />
                ) : (
                  <>
                    Create Account <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>

            <p className="text-white/30 text-sm text-center mt-6">
              Already have an account?{' '}
              <Link
                href="/auth/login"
                className="text-electric-400 hover:text-electric-300 font-medium transition-colors"
              >
                Sign in
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
