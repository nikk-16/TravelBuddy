'use client'

import { motion } from 'framer-motion'
import { Star, MapPin, ExternalLink, Wifi } from 'lucide-react'
import type { HotelOffer } from '@/lib/types'

interface HotelCardProps {
  hotel: HotelOffer
  index?: number
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`w-3 h-3 ${i < rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'}`}
        />
      ))}
    </div>
  )
}

export function HotelCard({ hotel, index = 0 }: HotelCardProps) {
  const priceFormatted = hotel.currency === 'USD'
    ? `$${hotel.price_per_night.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
    : hotel.currency === 'EUR'
    ? `€${hotel.price_per_night.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
    : `₹${hotel.price_per_night.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

  const totalFormatted = hotel.currency === 'USD'
    ? `$${hotel.total_price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
    : hotel.currency === 'EUR'
    ? `€${hotel.total_price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
    : `₹${hotel.total_price.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.08, duration: 0.4, ease: [0.21, 1.11, 0.81, 0.99] }}
      className="bg-white border border-amber-100 rounded-2xl overflow-hidden hover:shadow-amber-glow transition-shadow duration-300"
    >
      {/* Photo strip */}
      {hotel.images.length > 0 ? (
        <div className="relative h-36 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hotel.images[0]}
            alt={hotel.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          <div className="absolute bottom-2 left-3">
            <StarRating rating={hotel.star_rating} />
          </div>
        </div>
      ) : (
        <div className="h-36 bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center border-b border-amber-100">
          <span className="text-5xl">🏨</span>
        </div>
      )}

      <div className="p-4">
        {/* Name + rating */}
        <div className="flex items-start justify-between gap-2 mb-1">
          <div className="flex-1 min-w-0">
            <h3 className="text-gray-900 font-bold text-sm leading-tight truncate">{hotel.name}</h3>
            {!hotel.images.length && <StarRating rating={hotel.star_rating} />}
          </div>
          {hotel.review_score && (
            <div className="flex-shrink-0 bg-teal-600 text-white text-xs font-bold px-2 py-0.5 rounded-lg">
              {hotel.review_score.toFixed(1)}
            </div>
          )}
        </div>

        {/* Address */}
        {(hotel.address || hotel.city) && (
          <div className="flex items-center gap-1 text-gray-400 text-xs mb-3">
            <MapPin className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{hotel.address || hotel.city}</span>
          </div>
        )}

        {/* Amenities */}
        {hotel.amenities.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {hotel.amenities.slice(0, 3).map((a) => (
              <span
                key={a}
                className="bg-amber-50 text-amber-700 border border-amber-100 rounded-full text-[10px] px-2 py-0.5 font-medium"
              >
                {a}
              </span>
            ))}
            {hotel.amenities.length > 3 && (
              <span className="text-gray-400 text-[10px] px-1 py-0.5">
                +{hotel.amenities.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Price + CTA */}
        <div className="flex items-end justify-between pt-3 border-t border-amber-50">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-orange-500">{priceFormatted}</span>
              <span className="text-gray-400 text-xs">/night</span>
            </div>
            <p className="text-gray-400 text-[10px] mt-0.5">
              {totalFormatted} total · {hotel.room_type}
            </p>
          </div>

          {hotel.booking_url ? (
            <motion.a
              href={hotel.booking_url}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
            >
              Book <ExternalLink className="w-3 h-3" />
            </motion.a>
          ) : (
            <span className="text-gray-400 text-xs">Check availability</span>
          )}
        </div>
      </div>
    </motion.div>
  )
}
