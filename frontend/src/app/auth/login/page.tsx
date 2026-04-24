'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Mail, Lock, Globe2, Eye, EyeOff } from 'lucide-react'
import { authApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

export default function LoginPage() {
  const router = useRouter()
  const { setAuth } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const { data } = await authApi.login(email, password)
      setAuth(data.token, data.userId, data.email)
      router.push('/plan')
    } catch {
      setError('Invalid email or password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputBase =
    'w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm'

  const destinations = [
    { emoji: '🗼', city: 'Paris', country: 'France', price: '₹45,000', delay: 0, x: '8%', y: '22%' },
    { emoji: '🌴', city: 'Bali', country: 'Indonesia', price: '₹28,000', delay: 0.3, x: '48%', y: '48%' },
    { emoji: '⛩️', city: 'Tokyo', country: 'Japan', price: '₹62,000', delay: 0.6, x: '18%', y: '64%' },
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* ── Left decorative panel ── */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 relative overflow-hidden p-12"
        style={{ background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 60%, #f0f9ff 100%)' }}
      >
        {/* Floating destination cards */}
        {destinations.map((d) => (
          <motion.div
            key={d.city}
            className="absolute bg-white border border-gray-200 rounded-2xl p-3 shadow-sm"
            style={{ left: d.x, top: d.y }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: [0, -8, 0] }}
            transition={{ delay: d.delay, duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{d.emoji}</span>
              <div>
                <p className="text-gray-900 font-semibold text-sm">{d.city}</p>
                <p className="text-gray-400 text-xs">{d.country}</p>
              </div>
              <p className="text-blue-600 font-bold text-sm ml-3">{d.price}</p>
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
            Your next adventure<br />
            <span className="text-blue-600">starts here</span>
          </h2>
          <p className="text-gray-500 text-lg">Plan complete trips in seconds.</p>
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
            <h1 className="text-gray-900 font-bold text-2xl sm:text-3xl mb-1">Welcome back</h1>
            <p className="text-gray-500 text-sm mb-8">Sign in to your account</p>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                    placeholder="••••••••"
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
                  'Sign in'
                )}
              </button>
            </form>

            <p className="text-gray-500 text-sm text-center mt-6">
              Don&apos;t have an account?{' '}
              <Link
                href="/auth/register"
                className="text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                Sign up
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
