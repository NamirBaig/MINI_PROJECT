import React from 'react'

interface ShinyTextProps {
  text: string
  disabled?: boolean
  speed?: number
  className?: string
  shimmerColor?: string
  style?: React.CSSProperties
}

export default function ShinyText({
  text,
  disabled = false,
  speed = 3,
  className = '',
  shimmerColor = 'rgba(255, 255, 255, 0.95)',
  style = {},
}: ShinyTextProps) {
  const animationDuration = `${speed}s`

  return (
    <span
      className={`inline-block font-semibold ${className}`}
      style={{
        display: 'inline-block',
        background: disabled
          ? 'inherit'
          : `linear-gradient(120deg, rgba(255,255,255,0.4) 0%, ${shimmerColor} 50%, rgba(255,255,255,0.4) 100%)`,
        backgroundSize: '200% 100%',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: disabled ? 'inherit' : 'transparent',
        animation: disabled ? 'none' : `shinyShimmer ${animationDuration} linear infinite`,
        ...style,
      }}
    >
      {text}
    </span>
  )
}
