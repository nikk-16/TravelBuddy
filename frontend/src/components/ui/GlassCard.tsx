'use client'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface GlassCardProps {
  children: React.ReactNode
  className?: string
  hover?: boolean
  glow?: 'blue' | 'violet' | 'gold' | 'none'
  delay?: number
  animate?: boolean
}

export function GlassCard({ children, className, hover = false, glow = 'none', delay = 0, animate = true }: GlassCardProps) {
  const glowStyles = {
    blue: 'hover:shadow-glow-blue',
    violet: 'hover:shadow-glow-violet',
    gold: 'hover:shadow-glow-gold',
    none: '',
  }

  if (!animate) {
    return (
      <div
        className={cn(
          'glass rounded-2xl transition-all duration-300',
          glowStyles[glow],
          className
        )}
      >
        {children}
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      whileHover={hover ? { y: -4, scale: 1.01 } : undefined}
      className={cn(
        'glass rounded-2xl transition-all duration-300',
        glowStyles[glow],
        className
      )}
    >
      {children}
    </motion.div>
  )
}
