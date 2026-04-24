'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Globe2, User, LogIn } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuthStore } from '@/store/authStore'

export function TopNav() {
  const pathname = usePathname()
  const { token, clearAuth } = useAuthStore()

  // Hide on the plan page (has its own nav) and auth pages
  const hidden =
    pathname?.startsWith('/plan') ||
    pathname?.startsWith('/auth')

  if (hidden) return null

  return (
    <motion.header
      initial={{ y: -48, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white border-b border-gray-100 sticky top-0 z-50"
    >
      <div className="max-w-6xl mx-auto px-6 py-3.5 flex items-center justify-between">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center group-hover:bg-blue-700 transition-colors">
            <Globe2 className="w-4 h-4 text-white" />
          </div>
          <span className="text-gray-900 font-bold text-lg leading-none font-display tracking-tight">
            TravelBuddy
          </span>
        </Link>

        {/* Center link (desktop only) */}
        <nav className="hidden md:flex items-center">
          <Link
            href="/plan"
            className="text-gray-500 hover:text-gray-900 text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Plan a Trip
          </Link>
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {token ? (
            <>
              <Link
                href="/profile"
                className="hidden sm:inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-900 text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                Profile
              </Link>
              <button
                onClick={clearAuth}
                className="text-gray-400 hover:text-gray-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="hidden sm:inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-900 text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-1.5 bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

      </div>
    </motion.header>
  )
}
