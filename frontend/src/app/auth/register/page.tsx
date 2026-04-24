'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Mail, Lock, Globe2, Eye, EyeOff, User, CheckCircle2 } from 'lucide-react'
import { authApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

function getStrength(pw: string): null | 'weak' | 'fair' | 'good' | 'strong' {
  if (pw.length === 0) return null
  let score = 0
  if (pw.length >= 6) score++
  if (pw.length >= 10) score++
  if (/[A-Z]/.test(pw) || /[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  if (score <= 1) return 'weak'
  if (score === 2) return 'fair'
  if (score === 3) return 'good'
  return 'strong'
}

const strengthConfig = {
  weak:   { label: 'Weak',   color: 'bg-red-400',    text: 'text-red-500',    segments: 1 },
  fair:   { label: 'Fair',   color: 'bg-amber-400',  text: 'text-amber-500',  segments: 2 },
  good:   { label: 'Good',   color: 'bg-blue-400',   text: 'text-blue-500',   segments: 3 },
  strong: { label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-600', segments: 4 },
}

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

  const strength = getStrength(password)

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

  const inputBase =
    'w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm'

  const stats = [
    { icon: '🌍', stat: '150+', label: 'Countries covered', delay: 0, x: '8%', y: '22%' },
    { icon: '⚡', stat: '<30s', label: 'Full itinerary generated', delay: 0.25, x: '45%', y: '48%' },
    { icon: '✈️', stat: '10k+', label: 'Trips planned this month', delay: 0.5, x: '15%', y: '66%' },
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* ── Left decorative panel ── */}
      <div
        className="hidden lg:flex flex-col justify-between w-1/2 relative overflow-hidden p-12"
        style={{ background: 'linear-gradient(135deg, #f0f9ff 0%, #ffffff 60%, #eff6ff 100%)' }}
      >
        {/* Floating stat cards */}
        {stats.map((d) => (
          <motion.div
            key={d.label}
            className="absolute bg-white border border-gray-200 rounded-2xl p-3.5 shadow-sm"
            style={{ left: d.x, top: d.y }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: [0, -8, 0] }}
            transition={{ delay: d.delay, duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">{d.icon}</span>
              <div>
                <p className="text-gray-900 font-black text-lg leading-none">{d.stat}</p>
                <p className="text-gray-400 text-xs mt-0.5">{d.label}</p>
              </div>
            </div>
          </motion.div>
        ))}

        {/* Logo */}
        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm">
              <Globe2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-gray-900 font-bold text-xl">TravelBuddy</span>
          </Link>
        </div>

        {/* Tagline */}
        <div className="relative z-10">
          <h2 className="font-bold text-gray-900 text-5xl leading-tight mb-4">
            Join thousands of<br />
            <span className="text-blue-600">travellers</span>
          </h2>
          <p className="text-gray-500 text-lg">Plan smarter trips with AI.</p>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-white">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <Link href="/" className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center">
              <Globe2 className="w-4 h-4 text-white" />
            </div>
            <span className="text-gray-900 font-bold">TravelBuddy</span>
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-gray-900 font-bold text-2xl sm:text-3xl mb-1">Create your account</h1>
            <p className="text-gray-500 text-sm mb-8">Free forever. No credit card required.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Full name */}
              <div>
                <label className="block text-gray-700 text-sm font-medium mb-1.5">
                  Full name <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    className={`${inputBase} pl-10`}
                    placeholder="Alex Smith"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-gray-700 text-sm font-medium mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    required
                    className={`${inputBase} pl-10`}
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-gray-700 text-sm font-medium mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    className={`${inputBase} pl-10 pr-10`}
                    placeholder="Min. 6 characters"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password strength meter — 4 segments */}
                {strength && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 flex items-center gap-2"
                  >
                    <div className="flex gap-1 flex-1">
                      {[0, 1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                            i < strengthConfig[strength].segments
                              ? strengthConfig[strength].color
                              : 'bg-gray-200'
                          }`}
                        />
                      ))}
                    </div>
                    <span className={`text-xs font-medium ${strengthConfig[strength].text}`}>
                      {strengthConfig[strength].label}
                    </span>
                  </motion.div>
                )}
              </div>

              {/* Confirm password */}
              <div>
                <label className="block text-gray-700 text-sm font-medium mb-1.5">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    className={`${inputBase} pl-10 pr-10`}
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
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    </motion.span>
                  )}
                </div>
              </div>

              {/* Error */}
              {error && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-red-700 text-sm bg-red-50 border border-red-200 rounded-xl px-3 py-2.5"
                >
                  {error}
                </motion.p>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2 text-sm mt-2"
              >
                {loading ? (
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full inline-block"
                  />
                ) : (
                  'Create account'
                )}
              </button>
            </form>

            <p className="text-gray-500 text-sm text-center mt-6">
              Already have an account?{' '}
              <Link
                href="/auth/login"
                className="text-blue-600 hover:text-blue-700 font-medium transition-colors"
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
