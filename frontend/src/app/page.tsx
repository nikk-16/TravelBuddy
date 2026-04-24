'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import {
  Plane, MapPin, Sparkles, Bookmark, ChevronRight,
  Globe2, Star, TrendingUp, Compass, ChevronDown, Map, Wallet,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Logo } from '@/components/Logo'
import styles from '@/styles/landing.module.scss'

// ── Hero backgrounds cycling through India's finest ──────────────────────────
const HERO_SLIDES = [
  {
    id: 'goa',
    photo: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=1600&q=85&auto=format&fit=crop',
    headline: 'Sun, Sand & Serenity',
    sub: 'Goa',
    pill: 'Goa · 2h flight',
  },
  {
    id: 'manali',
    photo: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=1600&q=85&auto=format&fit=crop',
    headline: 'Peaks, Trails & Wonder',
    sub: 'Manali',
    pill: 'Manali · 1h flight + drive',
  },
  {
    id: 'kerala',
    photo: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=1600&q=85&auto=format&fit=crop',
    headline: 'Backwaters & Bliss',
    sub: 'Kerala',
    pill: 'Kerala · 2.5h flight',
  },
  {
    id: 'jaipur',
    photo: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=1600&q=85&auto=format&fit=crop',
    headline: 'Palaces & Desert Gold',
    sub: 'Rajasthan',
    pill: 'Jaipur · 1h flight',
  },
  {
    id: 'ladakh',
    photo: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1600&q=85&auto=format&fit=crop',
    headline: 'Glaciers & Sky High',
    sub: 'Leh-Ladakh',
    pill: 'Leh · 1.5h flight',
  },
]

// ── India featured destinations ───────────────────────────────────────────────
const INDIA_DESTINATIONS = [
  {
    name: 'Goa',
    tag: 'Beach Paradise',
    price: '₹15,000',
    duration: '3–5 days',
    photo: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600&h=480&q=80&auto=format&fit=crop',
    rating: '4.8',
  },
  {
    name: 'Manali',
    tag: 'Mountain Escape',
    price: '₹20,000',
    duration: '5–7 days',
    photo: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=600&h=480&q=80&auto=format&fit=crop',
    rating: '4.9',
  },
  {
    name: 'Jaipur',
    tag: 'Royal Heritage',
    price: '₹12,000',
    duration: '3–4 days',
    photo: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=600&h=480&q=80&auto=format&fit=crop',
    rating: '4.7',
  },
  {
    name: 'Kerala',
    tag: 'Backwater Bliss',
    price: '₹18,000',
    duration: '5–6 days',
    photo: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600&h=480&q=80&auto=format&fit=crop',
    rating: '4.9',
  },
  {
    name: 'Leh-Ladakh',
    tag: 'High Adventure',
    price: '₹25,000',
    duration: '7–10 days',
    photo: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&h=480&q=80&auto=format&fit=crop',
    rating: '4.9',
  },
  {
    name: 'Hampi',
    tag: 'Ancient Wonders',
    price: '₹10,000',
    duration: '2–3 days',
    photo: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?w=600&h=480&q=80&auto=format&fit=crop',
    rating: '4.7',
  },
]

// ── World destinations ─────────────────────────────────────────────────────────
const WORLD_DESTINATIONS = [
  {
    name: 'Bali',
    country: 'Indonesia',
    price: '₹38,000',
    photo: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=500&h=380&q=80&auto=format&fit=crop',
  },
  {
    name: 'Paris',
    country: 'France',
    price: '₹82,000',
    photo: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=500&h=380&q=80&auto=format&fit=crop',
  },
  {
    name: 'Dubai',
    country: 'UAE',
    price: '₹28,000',
    photo: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=500&h=380&q=80&auto=format&fit=crop',
  },
  {
    name: 'Tokyo',
    country: 'Japan',
    price: '₹72,000',
    photo: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=500&h=380&q=80&auto=format&fit=crop',
  },
]

// ── Ticker destinations ────────────────────────────────────────────────────────
const TICKER_ITEMS = [
  'Goa 🏖️', 'Manali 🏔️', 'Jaipur 🏰', 'Kerala 🌴', 'Leh-Ladakh 🏔️', 'Hampi 🗿',
  'Bali 🌺', 'Paris 🗼', 'Dubai 🌃', 'Tokyo 🌸', 'Maldives 🐠', 'Coorg ☕',
  'Pondicherry 🌊', 'Andaman 🐢', 'Mysore 🎭', 'Varanasi 🕌',
]

// ── Destination scroll chips ───────────────────────────────────────────────────
const QUICK_CHIPS = [
  '🏖️ Goa', '🏔️ Manali', '🏰 Jaipur', '🌴 Kerala', '🏔️ Leh', '🗿 Hampi',
  '🌊 Andaman', '☕ Coorg', '🎭 Mysore', '🕌 Varanasi', '🌺 Bali', '🌃 Dubai',
]

// ── FadeIn scroll wrapper ──────────────────────────────────────────────────────
function FadeIn({
  children, delay = 0, className = '',
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ── Star rating display ────────────────────────────────────────────────────────
function StarBadge({ rating }: { rating: string }) {
  return (
    <span className="inline-flex items-center gap-1 bg-black/30 backdrop-blur-sm text-white text-xs font-semibold px-2 py-0.5 rounded-full border border-white/20">
      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
      {rating}
    </span>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────
export default function HomePage() {
  const [mounted, setMounted] = useState(false)
  const [heroIndex, setHeroIndex] = useState(0)
  const [navScrolled, setNavScrolled] = useState(false)
  const { token } = useAuthStore()

  useEffect(() => {
    setMounted(true)
  }, [])

  // Auto-cycle hero every 5 s
  useEffect(() => {
    const id = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 5000)
    return () => clearInterval(id)
  }, [])

  // Nav blur on scroll
  useEffect(() => {
    const handleScroll = () => setNavScrolled(window.scrollY > 40)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const goToSlide = useCallback((i: number) => setHeroIndex(i), [])

  const currentSlide = HERO_SLIDES[heroIndex]

  return (
    <div className="min-h-screen bg-amber-50 overflow-x-hidden">

      {/* ── Navigation ──────────────────────────────────────────────────────── */}
      <motion.nav
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={[
          'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
          navScrolled
            ? 'bg-white/90 backdrop-blur-xl border-b border-orange-100 shadow-sm'
            : 'bg-transparent',
        ].join(' ')}
      >
        <div className="max-w-7xl mx-auto px-5 py-3.5 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-md">
              <Logo size={22} variant="white" />
            </div>
            <span
              className={[
                'font-extrabold text-lg tracking-tight transition-colors',
                navScrolled ? 'text-gray-900' : 'text-white',
              ].join(' ')}
            >
              TravelBuddy
            </span>
          </Link>

          {/* Centre links */}
          <div className="hidden md:flex items-center gap-1">
            {['Plan a Trip', 'Pricing'].map((label) => {
              const href = label === 'Plan a Trip' ? '/plan' : '/pricing'
              return (
                <Link
                  key={label}
                  href={href}
                  className={[
                    'text-sm font-medium px-4 py-2 rounded-lg transition-colors',
                    navScrolled
                      ? 'text-gray-600 hover:text-gray-900 hover:bg-orange-50'
                      : 'text-white/85 hover:text-white hover:bg-white/10',
                  ].join(' ')}
                >
                  {label}
                </Link>
              )
            })}
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {token ? (
              <Link
                href="/plan"
                className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors shadow-md"
              >
                Plan a Trip
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className={[
                    'hidden sm:inline-block text-sm font-medium px-4 py-2 rounded-lg transition-colors',
                    navScrolled
                      ? 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      : 'text-white/85 hover:text-white hover:bg-white/10',
                  ].join(' ')}
                >
                  Sign In
                </Link>
                <Link
                  href="/plan"
                  className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors shadow-md"
                >
                  Start Planning
                </Link>
              </>
            )}
          </div>
        </div>
      </motion.nav>

      {/* ── Hero ──────────────────────────────────────────────────────────────── */}
      <section className={styles.heroSection}>

        {/* Cycling background images */}
        <AnimatePresence mode="sync">
          <motion.img
            key={currentSlide.id}
            src={currentSlide.photo}
            alt={currentSlide.sub}
            className={styles.heroBg}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: 'easeInOut' }}
          />
        </AnimatePresence>

        {/* Gradient overlays */}
        <div className={styles.heroOverlay} />
        <div className={styles.heroOverlayWarm} />

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-5 pt-20 pb-36 text-center">

          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/25 text-white text-xs font-semibold px-4 py-2 rounded-full mb-7"
          >
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            India & Beyond · AI-Powered Trip Planning
          </motion.div>

          {/* Cycling headline */}
          <div className="mb-6 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.h1
                key={currentSlide.id + '-h1'}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -24 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className={`font-black text-white leading-tight tracking-tight ${styles.heroHeadline}`}
              >
                {currentSlide.headline}
              </motion.h1>
            </AnimatePresence>
          </div>

          {/* Sub-destination label */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id + '-sub'}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="flex items-center gap-2 text-amber-300 font-semibold text-lg mb-5"
            >
              <MapPin className="w-4 h-4" />
              {currentSlide.sub}
            </motion.div>
          </AnimatePresence>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="text-white/80 text-lg sm:text-xl max-w-xl mx-auto mb-10 leading-relaxed"
          >
            AI-powered trip planning. India and beyond.
          </motion.p>

          {/* CTA buttons */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.5 }}
            className="flex flex-col sm:flex-row gap-4 items-center justify-center mb-12"
          >
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/plan"
                className="inline-flex items-center gap-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold px-8 py-4 rounded-2xl text-base shadow-xl transition-colors"
              >
                <Plane className="w-5 h-5" />
                Plan Your Trip
                <ChevronRight className="w-4 h-4" />
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="#india"
                className="inline-flex items-center gap-2.5 border border-white/50 text-white hover:bg-white/10 font-semibold px-8 py-4 rounded-2xl text-base transition-colors backdrop-blur-sm"
              >
                <Compass className="w-5 h-5" />
                Explore India
              </Link>
            </motion.div>
          </motion.div>

          {/* Slide indicator dots */}
          <div className="flex items-center gap-2.5 mb-10">
            {HERO_SLIDES.map((slide, i) => (
              <button
                key={slide.id}
                onClick={() => goToSlide(i)}
                className={[
                  'rounded-full transition-all duration-300',
                  i === heroIndex
                    ? 'w-7 h-2.5 bg-amber-400'
                    : 'w-2.5 h-2.5 bg-white/40 hover:bg-white/60',
                ].join(' ')}
                aria-label={`Go to ${slide.sub}`}
              />
            ))}
          </div>

          {/* Horizontal scrollable quick chips */}
          <div className={styles.chipScroll + ' max-w-2xl mx-auto'}>
            {QUICK_CHIPS.map((chip) => {
              // Strip leading emoji + space to get clean destination name
              const dest = chip.replace(/^\S+\s+/, '')
              return (
                <Link
                  key={chip}
                  href={`/plan?to=${encodeURIComponent(dest)}`}
                  className="flex-shrink-0 inline-flex items-center gap-1.5 bg-black/30 backdrop-blur-md border border-white/20 text-white text-sm font-medium px-4 py-2 rounded-full hover:bg-white/20 transition-colors"
                >
                  {chip}
                </Link>
              )
            })}
          </div>
        </div>

        {/* Scroll caret */}
        <div className={styles.scrollCaret + ' absolute bottom-7 left-1/2 -translate-x-1/2 text-white/60 z-10'}>
          <ChevronDown className="w-6 h-6" />
        </div>
      </section>

      {/* ── Destination ticker ─────────────────────────────────────────────── */}
      <section className="py-5 border-y border-orange-200 bg-orange-50 overflow-hidden">
        <div className="flex whitespace-nowrap">
          <motion.div
            animate={{ x: '-50%' }}
            transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
            className="flex items-center gap-10 text-orange-700 text-sm font-semibold"
          >
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
              <span key={i} className="flex items-center gap-3 flex-shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                {item}
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── India Featured Destinations ───────────────────────────────────── */}
      <section id="india" className="py-24 px-5 bg-amber-50">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-700 text-xs font-bold px-4 py-2 rounded-full mb-5 uppercase tracking-widest">
              <TrendingUp className="w-3.5 h-3.5" />
              Trending in India
            </div>
            <h2 className="font-black text-gray-900 text-3xl sm:text-5xl leading-tight mb-4">
              Discover{' '}
              <span className="text-orange-500">Incredible India</span>
            </h2>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">
              From Himalayan peaks to tropical backwaters — your next adventure is closer than you think.
            </p>
          </FadeIn>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {INDIA_DESTINATIONS.map((dest, i) => (
              <FadeIn key={dest.name} delay={i * 0.07}>
                <Link href={`/plan?to=${encodeURIComponent(dest.name)}`}>
                  <motion.div
                    whileHover={{ scale: 1.03, y: -4 }}
                    whileTap={{ scale: 0.98 }}
                    className={styles.destinationCard + ' h-72 group'}
                  >
                    <img
                      src={dest.photo}
                      alt={dest.name}
                      className={styles.destinationCardImg}
                    />
                    {/* Gradient */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    {/* Content */}
                    <div className="absolute inset-0 flex flex-col justify-between p-5">
                      <div className="flex justify-between items-start">
                        <span className="bg-orange-500/90 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-full">
                          {dest.tag}
                        </span>
                        <StarBadge rating={dest.rating} />
                      </div>
                      <div>
                        <h3 className="text-white font-black text-2xl mb-1">{dest.name}</h3>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-amber-300 text-sm font-semibold">
                            <span>from {dest.price}</span>
                            <span className="text-white/50">·</span>
                            <span className="text-white/70">{dest.duration}</span>
                          </div>
                          <div className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center group-hover:bg-orange-500 transition-colors">
                            <ChevronRight className="w-4 h-4 text-white" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </Link>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ──────────────────────────────────────────────────── */}
      <section className="py-24 px-5 bg-white">
        <div className="max-w-5xl mx-auto">
          <FadeIn className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-teal-50 text-teal-700 text-xs font-bold px-4 py-2 rounded-full mb-5 uppercase tracking-widest">
              <Compass className="w-3.5 h-3.5" />
              How It Works
            </div>
            <h2 className="font-black text-gray-900 text-3xl sm:text-5xl leading-tight">
              Three steps to your{' '}
              <span className="text-teal-600">perfect trip</span>
            </h2>
          </FadeIn>

          <div className="grid md:grid-cols-3 gap-7">
            {[
              {
                step: '01',
                icon: MapPin,
                iconClass: styles.iconAmber,
                title: 'Tell us where',
                desc: "Enter your destination, dates, party size, and budget. That's it — we handle everything else.",
                delay: 0,
              },
              {
                step: '02',
                icon: Globe2,
                iconClass: styles.iconTeal,
                title: 'We search everything',
                desc: 'Multiple AI agents simultaneously search flights, hotels, restaurants and attractions in real time.',
                delay: 0.1,
              },
              {
                step: '03',
                icon: Map,
                iconClass: styles.iconOrange,
                title: 'Get your plan',
                desc: 'A complete day-by-day itinerary with booking links, maps, restaurant picks and a budget breakdown.',
                delay: 0.2,
              },
            ].map((item) => (
              <FadeIn key={item.step} delay={item.delay}>
                <motion.div
                  whileHover={{ y: -4 }}
                  className="bg-amber-50 rounded-2xl p-8 border border-amber-100 relative overflow-hidden group hover:border-orange-200 transition-colors"
                >
                  <span className={styles.stepNumber}>{item.step}</span>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 ${item.iconClass}`}>
                    <item.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-gray-900 font-bold text-xl mb-3">{item.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                </motion.div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────────────────── */}
      <section className="py-24 px-5 bg-orange-50">
        <div className="max-w-6xl mx-auto">
          <FadeIn className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-700 text-xs font-bold px-4 py-2 rounded-full mb-5 uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" />
              Features
            </div>
            <h2 className="font-black text-gray-900 text-3xl sm:text-5xl leading-tight">
              Everything your trip needs,{' '}
              <span className="text-orange-500">in one place</span>
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: Sparkles,
                iconClass: styles.iconAmber,
                title: 'AI-Powered Planning',
                desc: 'Specialist AI agents search flights, hotels, and attractions simultaneously — building your itinerary in seconds.',
                delay: 0,
              },
              {
                icon: Plane,
                iconClass: styles.iconTeal,
                title: 'Live Flight Search',
                desc: 'Real-time search across all airlines with price comparison, layover details, and direct booking links.',
                delay: 0.07,
              },
              {
                icon: Bookmark,
                iconClass: styles.iconOrange,
                title: 'Save & Share',
                desc: 'Save your itinerary, download a beautiful PDF, and share your travel plans with your group.',
                delay: 0.14,
              },
              {
                icon: Map,
                iconClass: styles.iconAmber,
                title: 'Day-by-Day Itinerary',
                desc: 'A detailed daily schedule with timings, venues, restaurants, and local hidden gems tailored for you.',
                delay: 0.21,
              },
              {
                icon: Wallet,
                iconClass: styles.iconTeal,
                title: 'Budget Breakdown',
                desc: 'Per-person cost estimates across flights, stays, food, and activities — know your spend before you go.',
                delay: 0.28,
              },
              {
                icon: Globe2,
                iconClass: styles.iconOrange,
                title: 'India & World',
                desc: 'Plan domestic trips across India or international adventures — the same great experience everywhere.',
                delay: 0.35,
              },
            ].map((feat) => (
              <FadeIn key={feat.title} delay={feat.delay}>
                <motion.div
                  whileHover={{ y: -4, scale: 1.01 }}
                  className="bg-white rounded-2xl p-7 border border-orange-100 shadow-sm hover:shadow-md hover:border-orange-200 transition-all"
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-5 ${feat.iconClass}`}>
                    <feat.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-gray-900 font-bold text-base mb-2">{feat.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{feat.desc}</p>
                </motion.div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── World Destinations ────────────────────────────────────────────── */}
      <section className="py-24 px-5 bg-white">
        <div className="max-w-7xl mx-auto">
          <FadeIn className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-teal-50 text-teal-700 text-xs font-bold px-4 py-2 rounded-full mb-5 uppercase tracking-widest">
              <Globe2 className="w-3.5 h-3.5" />
              World
            </div>
            <h2 className="font-black text-gray-900 text-3xl sm:text-5xl leading-tight mb-4">
              Beyond borders
            </h2>
            <p className="text-gray-500 text-lg max-w-md mx-auto">
              Ready to go international? We plan the whole thing — visa tips included.
            </p>
          </FadeIn>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {WORLD_DESTINATIONS.map((dest, i) => (
              <FadeIn key={dest.name} delay={i * 0.08}>
                <Link href={`/plan?to=${encodeURIComponent(dest.name)}`}>
                  <motion.div
                    whileHover={{ scale: 1.03, y: -4 }}
                    whileTap={{ scale: 0.98 }}
                    className={styles.worldCard + ' h-56'}
                  >
                    <img
                      src={dest.photo}
                      alt={dest.name}
                      className={styles.worldCardImg}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-white font-bold text-lg leading-tight">{dest.name}</p>
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-white/65 text-xs">{dest.country}</p>
                        <span className="bg-teal-500/80 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-0.5 rounded-full">
                          {dest.price}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </Link>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats strip ───────────────────────────────────────────────────── */}
      <section className="py-16 px-5 bg-amber-50 border-y border-amber-100">
        <div className="max-w-4xl mx-auto">
          <FadeIn>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { value: '50+', label: 'Indian Destinations' },
                { value: '100+', label: 'World Destinations' },
                { value: '< 30s', label: 'Planning Time' },
                { value: '₹299', label: 'Per Month' },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                >
                  <p className="font-black text-orange-500 text-3xl sm:text-4xl mb-1">
                    {stat.value}
                  </p>
                  <p className="text-gray-500 text-sm font-medium">{stat.label}</p>
                </motion.div>
              ))}
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="py-24 px-5 bg-white">
        <FadeIn>
          <div className={styles.ctaBg + ' max-w-4xl mx-auto rounded-3xl px-10 py-16 sm:py-20 text-center'}>
            <div className="relative z-10">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
              >
                <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/25 text-white text-xs font-semibold px-4 py-2 rounded-full mb-7">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Start planning in seconds
                </div>
                <h2 className="font-black text-white text-4xl sm:text-6xl leading-tight mb-5">
                  Where are you<br />going next?
                </h2>
                <p className="text-white/80 text-lg mb-10 max-w-md mx-auto leading-relaxed">
                  Tell us your dream destination. We'll handle flights, hotels, restaurants, and every day in between.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
                    <Link
                      href="/plan"
                      className="inline-flex items-center gap-2.5 bg-white text-orange-600 font-bold px-9 py-4 rounded-2xl text-base hover:bg-orange-50 transition-colors shadow-xl"
                    >
                      <Plane className="w-5 h-5" />
                      Plan My Trip
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <Link
                      href="/pricing"
                      className="inline-flex items-center gap-2.5 border border-white/40 text-white hover:bg-white/10 font-semibold px-9 py-4 rounded-2xl text-base transition-colors backdrop-blur-sm"
                    >
                      View Pricing
                    </Link>
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </div>
        </FadeIn>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="bg-gray-900 text-white py-12 px-5">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 mb-10">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-md">
                <Logo size={24} variant="white" />
              </div>
              <div>
                <p className="font-extrabold text-lg tracking-tight">TravelBuddy</p>
                <p className="text-gray-400 text-xs">India & Beyond</p>
              </div>
            </div>

            {/* Links */}
            <div className="flex flex-wrap gap-6 text-sm text-gray-400">
              <Link href="/plan"          className="hover:text-white transition-colors">Plan a Trip</Link>
              <Link href="/pricing"       className="hover:text-white transition-colors">Pricing</Link>
              <Link href="/auth/login"    className="hover:text-white transition-colors">Sign In</Link>
              <Link href="/auth/register" className="hover:text-white transition-colors">Create Account</Link>
              <Link href="/profile"       className="hover:text-white transition-colors">My Profile</Link>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-gray-500 text-sm">
            <p>© 2025 TravelBuddy. Made with ♥ for wanderers.</p>
            <p className="text-gray-600 text-xs">Prices are estimates. Always check live fares before booking.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
