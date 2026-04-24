'use client'

interface LogoProps {
  size?: number
  className?: string
  /** 'color' = filled blue globe (default), 'white' = all white for dark backgrounds */
  variant?: 'color' | 'white'
}

export function Logo({ size = 32, className = '', variant = 'color' }: LogoProps) {
  const lines = 'rgba(255,255,255,0.55)'
  const pin = '#ffffff'
  const bg = variant === 'white' ? 'rgba(255,255,255,0.15)' : '#2563eb'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Globe circle */}
      <circle cx="16" cy="16" r="13.5" fill={bg} />

      {/* Longitude meridian (center vertical oval) */}
      <ellipse
        cx="16" cy="16"
        rx="5.5" ry="13.5"
        stroke={lines}
        strokeWidth="1.2"
        fill="none"
      />

      {/* Equator line */}
      <line x1="2.5" y1="16" x2="29.5" y2="16" stroke={lines} strokeWidth="1.2" />

      {/* Upper latitude arc */}
      <path
        d="M6.5 10.5 Q16 7.5 25.5 10.5"
        stroke={lines}
        strokeWidth="1"
        fill="none"
      />

      {/* Lower latitude arc */}
      <path
        d="M6.5 21.5 Q16 24.5 25.5 21.5"
        stroke={lines}
        strokeWidth="1"
        fill="none"
      />

      {/* Location pin dot */}
      <circle cx="16" cy="10" r="2.8" fill={pin} />

      {/* Pin tail */}
      <line
        x1="16" y1="12.6"
        x2="16" y2="15.5"
        stroke={pin}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}
