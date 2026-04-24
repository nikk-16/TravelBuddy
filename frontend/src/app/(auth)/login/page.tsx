'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Mail, Lock, ArrowRight, Globe2, Eye, EyeOff } from 'lucide-react'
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

  const inputClass =
    'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-white/30 focus:outline-none focus:border-electric-500/60 transition-all text-sm'

  return (
    <div className="min-h-screen bg-space-950 flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 relative overflow-hidden p-12">
        <div className="absolute inset-0 bg-aurora" />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(135deg, rgba(14,165,233,0.2) 0%, rgba(139,92,246,0.3) 100%)' }}
        />

        {/* Floating destination cards */}
        {[
          { emoji: '🗼', city: 'Paris', country: 'France', price: '₹45,000', delay: 0, x: '10%', y: '25%' },
          { emoji: '🌴', city: 'Bali', country: 'Indonesia', price: '₹28,000', delay: 0.3, x: '50%', y: '50%' },
          { emoji: '⛩️', city: 'Tokyo', country: 'Japan', price: '₹62,000', delay: 0.6, x: '20%', y: '65%' },
        ].map((d) => (
          <motion.div
            key={d.city}
            className="absolute glass rounded-2xl p-3 shadow-card"
            style={{ left: d.x, top: d.y }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: [0, -8, 0] }}
            transition={{ delay: d.delay, duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{d.emoji}</span>
              <div>
                <p className="text-white font-semibold text-sm">{d.city}</p>
                <p className="text-white/40 text-xs">{d.country}</p>
              </div>
              <p className="text-electric-400 font-bold text-sm ml-3">{d.price}</p>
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
            The world is<br />
            <span className="text-gradient">waiting for you</span>
          </h2>
          <p className="text-white/50 text-lg">AI-powered travel planning in seconds.</p>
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
            <h1 className="font-display font-black text-white text-3xl sm:text-4xl mb-2">Welcome back</h1>
            <p className="text-white/40 text-sm mb-8">Sign in to continue planning your adventures.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                    placeholder="••••••••"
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
              </div>

              {error && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2"
                >
                  {error}
                </motion.p>
              )}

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
                    Sign In <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>

            <p className="text-white/30 text-sm text-center mt-6">
              Don&apos;t have an account?{' '}
              <Link
                href="/auth/register"
                className="text-electric-400 hover:text-electric-300 font-medium transition-colors"
              >
                Sign up free
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
