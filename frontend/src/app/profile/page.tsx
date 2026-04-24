'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { userApi, savedItineraryApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import type { UserProfile, SavedItinerary } from '@/lib/types'
import {
  User, Bookmark, LogOut, ArrowLeft,
  Trash2, ExternalLink, Check, Globe2, Edit2,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'

export default function ProfilePage() {
  const router = useRouter()
  const { token, clearAuth, setProfile } = useAuthStore()

  const [profile, setLocalProfile] = useState<UserProfile | null>(null)
  const [savedItineraries, setSavedItineraries] = useState<SavedItinerary[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState(false)
  const [fullName, setFullName] = useState('')
  const [savingName, setSavingName] = useState(false)

  useEffect(() => {
    if (!token) { router.push('/auth/login'); return }
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const loadAll = async () => {
    try {
      const [pRes, iRes] = await Promise.all([
        userApi.getProfile(),
        savedItineraryApi.getAll(),
      ])
      setLocalProfile(pRes.data)
      setProfile(pRes.data)
      setSavedItineraries(iRes.data)
      setFullName(pRes.data.fullName || '')
    } catch (e) {
      console.error('Failed to load profile data', e)
    } finally {
      setLoading(false)
    }
  }

  const saveName = async () => {
    setSavingName(true)
    try {
      const { data } = await userApi.updateProfile(fullName)
      setLocalProfile(data)
      setProfile(data)
      setEditingName(false)
    } catch (e) {
      console.error('Failed to update name', e)
    } finally {
      setSavingName(false)
    }
  }

  const deleteItinerary = async (id: string) => {
    setDeletingId(id)
    try {
      await savedItineraryApi.delete(id)
      setSavedItineraries((prev) => prev.filter((i) => i.id !== id))
    } catch (e) {
      console.error('Failed to delete itinerary', e)
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-sand-50 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-2 border-amber-200 border-t-ember-500 rounded-full"
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-sand-50">
      {/* Nav */}
      <nav className="bg-white border-b border-amber-100 sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-xl bg-ember-500 flex items-center justify-center group-hover:bg-ember-600 transition-colors">
              <Globe2 className="w-4 h-4 text-white" />
            </div>
            <span className="text-gray-900 font-bold text-base">TravelBuddy</span>
          </Link>
          <button
            onClick={() => { clearAuth(); router.push('/') }}
            className="flex items-center gap-1.5 text-gray-400 hover:text-red-500 transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-5 sm:px-6 py-8 space-y-4">
        {/* Back */}
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}>
          <Link
            href="/plan"
            className="inline-flex items-center gap-1.5 text-amber-700 hover:text-amber-900 text-sm transition-colors group mb-2"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Back to Planning
          </Link>
        </motion.div>

        {/* Profile card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white border border-amber-100 rounded-2xl p-6"
        >
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-ember-500 flex items-center justify-center flex-shrink-0">
              <User className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <AnimatePresence mode="wait">
                {editingName ? (
                  <motion.div
                    key="edit"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2 mb-1"
                  >
                    <input
                      className="flex-1 bg-white border border-amber-200 rounded-lg px-3 py-1.5 text-gray-900 text-sm focus:ring-2 focus:ring-amber-400 focus:border-transparent outline-none"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') saveName() }}
                      autoFocus
                    />
                    <button
                      onClick={saveName}
                      disabled={savingName}
                      className="w-7 h-7 rounded-lg bg-ember-500 flex items-center justify-center text-white disabled:opacity-50 flex-shrink-0"
                    >
                      {savingName ? (
                        <motion.span
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                          className="block w-3 h-3 border-2 border-white/30 border-t-white rounded-full"
                        />
                      ) : (
                        <Check className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      onClick={() => setEditingName(false)}
                      className="w-7 h-7 rounded-lg border border-amber-100 text-gray-400 hover:text-gray-700 flex items-center justify-center text-xs flex-shrink-0"
                    >
                      ✕
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="view"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-1.5 mb-1"
                  >
                    <h1 className="text-gray-900 font-bold text-xl truncate">
                      {profile?.fullName || 'Traveller'}
                    </h1>
                    <button
                      onClick={() => setEditingName(true)}
                      className="text-gray-300 hover:text-gray-500 transition-colors p-1 rounded"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
              <p className="text-gray-500 text-sm">{profile?.email}</p>
              <p className="text-gray-400 text-xs mt-0.5">
                Member since{' '}
                {profile?.createdAt ? format(parseISO(profile.createdAt), 'MMM yyyy') : '—'}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Saved itineraries */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white border border-amber-100 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-ember-500" />
              <h2 className="text-gray-900 font-semibold text-base">Saved Itineraries</h2>
            </div>
            <span className="text-gray-400 text-xs bg-amber-50 border border-amber-100 px-3 py-1 rounded-full">
              {savedItineraries.length} saved
            </span>
          </div>

          {savedItineraries.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="text-4xl mb-3"
              >
                🗺️
              </motion.div>
              <p className="text-gray-600 font-medium text-sm mb-1">No saved itineraries yet</p>
              <p className="text-gray-400 text-xs">Plan a trip and save it to see it here.</p>
              <Link
                href="/plan"
                className="mt-3 text-ember-500 hover:text-ember-600 text-xs font-medium underline underline-offset-2 transition-colors"
              >
                Plan a trip →
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {savedItineraries.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12, height: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="flex items-center gap-3 p-4 rounded-xl border border-amber-100 hover:bg-amber-50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center flex-shrink-0 text-lg">
                      🌍
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-gray-900 font-medium text-sm truncate">{item.name}</p>
                      <p className="text-gray-400 text-xs mt-0.5">
                        {item.origin} → {item.destination}
                        {' · '}
                        {format(parseISO(item.departureDate), 'dd MMM yyyy')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Link
                        href={`/plan/${item.tripId}`}
                        className="p-2 text-gray-300 hover:text-ember-500 transition-colors rounded-lg hover:bg-amber-50"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => deleteItinerary(item.id)}
                        disabled={deletingId === item.id}
                        className="p-2 text-gray-300 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 disabled:opacity-40"
                      >
                        {deletingId === item.id ? (
                          <motion.span
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                            className="block w-4 h-4 border-2 border-gray-200 border-t-gray-500 rounded-full"
                          />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </motion.div>

        <div className="h-8" />
      </div>
    </div>
  )
}
