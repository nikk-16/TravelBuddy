'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, Calendar, Users, DollarSign, Plane, ArrowRight, LocateFixed, Loader2 } from 'lucide-react'
import { tripApi, planApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { SignInModal } from '@/components/SignInModal'

interface TripFormProps {
  onPlanStart: (sessionId: string, tripId: string) => void
  initialDestination?: string
  initialOrigin?: string
}

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD']

const INDIA_DESTINATIONS = [
  'Goa',
  'Manali',
  'Jaipur',
  'Kerala',
  'Leh-Ladakh',
  'Hampi',
  'Rishikesh',
  'Darjeeling',
  'Udaipur',
  'Coorg',
]

const WORLD_DESTINATIONS = [
  'Bali',
  'Paris',
  'Dubai',
  'Tokyo',
  'Maldives',
  'Singapore',
  'Bangkok',
  'New York',
]

/** Returns an emoji hint based on destination keywords. */
function destinationEmoji(destination: string): string {
  const d = destination.toLowerCase()
  if (
    d.includes('goa') ||
    d.includes('maldives') ||
    d.includes('bali') ||
    d.includes('phuket') ||
    d.includes('beach') ||
    d.includes('coorg') ||
    d.includes('kerala')
  )
    return '🏖️'
  if (
    d.includes('manali') ||
    d.includes('leh') ||
    d.includes('ladakh') ||
    d.includes('darjeeling') ||
    d.includes('mountain') ||
    d.includes('himachal') ||
    d.includes('shimla') ||
    d.includes('rishikesh')
  )
    return '🏔️'
  if (
    d.includes('hampi') ||
    d.includes('varanasi') ||
    d.includes('temple') ||
    d.includes('ayodhya') ||
    d.includes('tirupati') ||
    d.includes('haridwar') ||
    d.includes('udaipur') ||
    d.includes('jaipur')
  )
    return '🛕'
  return '🏙️'
}

const inputClass =
  'w-full bg-white border border-amber-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-amber-400 outline-none transition-all text-sm'
const labelClass = 'block text-gray-600 text-sm font-medium mb-1.5'

export function TripForm({ onPlanStart, initialDestination, initialOrigin }: TripFormProps) {
  const { token } = useAuthStore()

  const [form, setForm] = useState({
    origin: initialOrigin || '',
    destination: initialDestination || '',
    departureDate: '',
    returnDate: '',
    partySize: 1,
    budgetTotal: '',
    currency: 'INR',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showSignIn, setShowSignIn] = useState(false)

  // Geolocation state
  const [geoLoading, setGeoLoading] = useState(false)

  // Destination suggestions state
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [destQuery, setDestQuery] = useState(initialDestination || '')
  const suggestionsRef = useRef<HTMLDivElement>(null)
  const destInputRef = useRef<HTMLInputElement>(null)

  const set = (key: string, value: string | number) =>
    setForm(prev => ({ ...prev, [key]: value }))

  // Auto-geolocate origin on mount (only if origin not pre-filled)
  useEffect(() => {
    if (initialOrigin || !navigator.geolocation) return
    setGeoLoading(true)
    navigator.geolocation.getCurrentPosition(
      async pos => {
        try {
          const { latitude: lat, longitude: lon } = pos.coords
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
            { headers: { 'Accept-Language': 'en' } },
          )
          if (!res.ok) throw new Error('geocode failed')
          const data = await res.json()
          const addr = data.address ?? {}
          const city = addr.city || addr.town || addr.village || addr.county || ''
          const country = addr.country || 'India'
          set('origin', city ? `${city}, ${country}` : country)
        } catch {
          // silent fail
        } finally {
          setGeoLoading(false)
        }
      },
      () => setGeoLoading(false),
      { timeout: 8000 },
    )
  // Only run once on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Close suggestions when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target as Node) &&
        destInputRef.current &&
        !destInputRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Geolocation auto-fill
  const handleGeolocate = useCallback(() => {
    if (!navigator.geolocation) return
    setGeoLoading(true)
    navigator.geolocation.getCurrentPosition(
      async pos => {
        try {
          const { latitude: lat, longitude: lon } = pos.coords
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
            { headers: { 'Accept-Language': 'en' } },
          )
          if (!res.ok) throw new Error('Nominatim error')
          const data = await res.json()
          const addr = data.address ?? {}
          const city = addr.city || addr.town || addr.village || addr.county || ''
          const country = addr.country || 'India'
          const label = city ? `${city}, ${country}` : `${country}`
          set('origin', label)
        } catch {
          // Silently ignore — don't disrupt the user
        } finally {
          setGeoLoading(false)
        }
      },
      () => {
        // Permission denied or error — do nothing
        setGeoLoading(false)
      },
      { timeout: 8000 },
    )
  }, [])

  // Filtered suggestions based on typed query
  const filteredIndia = destQuery
    ? INDIA_DESTINATIONS.filter(d => d.toLowerCase().includes(destQuery.toLowerCase()))
    : INDIA_DESTINATIONS

  const filteredWorld = destQuery
    ? WORLD_DESTINATIONS.filter(d => d.toLowerCase().includes(destQuery.toLowerCase()))
    : WORLD_DESTINATIONS

  const hasSuggestions = filteredIndia.length > 0 || filteredWorld.length > 0

  const pickDestination = (dest: string) => {
    set('destination', dest)
    setDestQuery(dest)
    setShowSuggestions(false)
    destInputRef.current?.blur()
  }

  const doSubmit = async () => {
    setLoading(true)
    setError(null)
    try {
      const tripPayload = {
        origin: form.origin,
        destination: form.destination,
        departureDate: form.departureDate,
        returnDate: form.returnDate || undefined,
        partySize: form.partySize,
        currency: form.currency,
        budgetTotal: form.budgetTotal ? parseFloat(form.budgetTotal) : undefined,
        title: `${form.origin} → ${form.destination}`,
      }
      const { data: trip } = await tripApi.create(tripPayload)
      const { data: plan } = await planApi.start(trip.id)
      onPlanStart(plan.sessionId, plan.tripId)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.origin || !form.destination || !form.departureDate) {
      setError('Please fill in origin, destination and departure date.')
      return
    }
    setError(null)
    if (!token) {
      setShowSignIn(true)
      return
    }
    await doSubmit()
  }

  const destEmoji = form.destination ? destinationEmoji(form.destination) : null

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* From */}
        <div>
          <label className={labelClass}>From</label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500 pointer-events-none" />
            <input
              className={`${inputClass} pl-10 pr-10`}
              placeholder="Mumbai, Delhi, London…"
              value={form.origin}
              onChange={e => set('origin', e.target.value)}
            />
            {/* Geolocation button */}
            <button
              type="button"
              onClick={handleGeolocate}
              disabled={geoLoading}
              title="Use my current location"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-400 hover:text-amber-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {geoLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Animated arrow connector */}
        <div className="flex items-center justify-center">
          <motion.div
            animate={{ y: [0, 3, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-8 h-8 bg-amber-50 border border-amber-200 rounded-full flex items-center justify-center"
          >
            <ArrowRight className="w-3.5 h-3.5 text-amber-500 rotate-90" />
          </motion.div>
        </div>

        {/* To — with suggestions dropdown */}
        <div>
          <label className={labelClass}>
            To{' '}
            {destEmoji && (
              <motion.span
                key={destEmoji}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                className="ml-1"
              >
                {destEmoji}
              </motion.span>
            )}
          </label>
          <div className="relative">
            <Plane className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500 pointer-events-none" />
            <input
              ref={destInputRef}
              className={`${inputClass} pl-10`}
              placeholder="Paris, Bali, Tokyo…"
              value={destQuery || form.destination}
              onFocus={() => setShowSuggestions(true)}
              onChange={e => {
                const val = e.target.value
                setDestQuery(val)
                set('destination', val)
                if (!showSuggestions) setShowSuggestions(true)
              }}
              autoComplete="off"
            />

            {/* Suggestions dropdown */}
            <AnimatePresence>
              {showSuggestions && hasSuggestions && (
                <motion.div
                  ref={suggestionsRef}
                  key="suggestions"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-amber-100 rounded-xl shadow-lg overflow-hidden"
                >
                  {filteredIndia.length > 0 && (
                    <div>
                      <div className="px-3 pt-2.5 pb-1 text-xs font-semibold text-amber-500 tracking-wide uppercase">
                        🇮🇳 Popular in India
                      </div>
                      <div className="flex flex-wrap gap-1.5 px-3 pb-2.5">
                        {filteredIndia.map(dest => (
                          <button
                            key={dest}
                            type="button"
                            onMouseDown={e => {
                              e.preventDefault()
                              pickDestination(dest)
                            }}
                            className="px-2.5 py-1 rounded-full text-xs bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 hover:border-amber-400 transition-colors font-medium"
                          >
                            {dest}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredWorld.length > 0 && (
                    <div className="border-t border-amber-50">
                      <div className="px-3 pt-2.5 pb-1 text-xs font-semibold text-orange-400 tracking-wide uppercase">
                        🌍 World Destinations
                      </div>
                      <div className="flex flex-wrap gap-1.5 px-3 pb-2.5">
                        {filteredWorld.map(dest => (
                          <button
                            key={dest}
                            type="button"
                            onMouseDown={e => {
                              e.preventDefault()
                              pickDestination(dest)
                            }}
                            className="px-2.5 py-1 rounded-full text-xs bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 hover:border-orange-400 transition-colors font-medium"
                          >
                            {dest}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Depart</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500 pointer-events-none" />
              <input
                type="date"
                className={`${inputClass} pl-10 [color-scheme:light]`}
                value={form.departureDate}
                onChange={e => set('departureDate', e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Return</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500 pointer-events-none" />
              <input
                type="date"
                className={`${inputClass} pl-10 [color-scheme:light]`}
                value={form.returnDate}
                onChange={e => set('returnDate', e.target.value)}
                min={form.departureDate || new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
        </div>

        {/* Party size + Currency */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Travellers</label>
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500" />
              <input
                type="number"
                min={1}
                max={20}
                className={`${inputClass} pl-10`}
                value={form.partySize}
                onChange={e => set('partySize', parseInt(e.target.value) || 1)}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Currency</label>
            <select
              className={inputClass}
              value={form.currency}
              onChange={e => set('currency', e.target.value)}
            >
              {CURRENCIES.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Budget (optional) */}
        <div>
          <label className={labelClass}>Budget (optional)</label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500" />
            <input
              type="number"
              className={`${inputClass} pl-10`}
              placeholder="Total trip budget"
              value={form.budgetTotal}
              onChange={e => set('budgetTotal', e.target.value)}
            />
          </div>
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.p
              key="error"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="text-red-700 text-sm bg-red-50 border border-red-200 rounded-xl px-3 py-2"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Submit */}
        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3.5 rounded-xl text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="inline-block w-4 h-4 border-2 border-orange-200 border-t-orange-500 rounded-full"
              />
              Finding your trip...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <Plane className="w-4 h-4" />
              Find My Perfect Trip
            </span>
          )}
        </motion.button>
      </form>

      <SignInModal
        isOpen={showSignIn}
        onClose={() => setShowSignIn(false)}
        onSuccess={async () => {
          setShowSignIn(false)
          await doSubmit()
        }}
        message={`Sign in to plan your trip to ${form.destination || 'your destination'}`}
      />
    </>
  )
}
