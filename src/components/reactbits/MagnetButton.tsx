import React, { useRef, useState, useCallback } from 'react'
import { motion } from 'framer-motion'

interface MagnetButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  magnetStrength?: number
  activeDistance?: number
}

export default function MagnetButton({
  children,
  magnetStrength = 0.28,
  activeDistance = 80,
  style = {},
  className = '',
  onClick,
  ...props
}: MagnetButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 })

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    if (!buttonRef.current) return
    const { left, top, width, height } = buttonRef.current.getBoundingClientRect()
    const centerX = left + width / 2
    const centerY = top + height / 2

    const distX = e.clientX - centerX
    const distY = e.clientY - centerY
    const distance = Math.hypot(distX, distY)

    if (distance < activeDistance) {
      setPosition({
        x: distX * magnetStrength,
        y: distY * magnetStrength,
      })
    } else {
      setPosition({ x: 0, y: 0 })
    }
  }, [magnetStrength, activeDistance])

  const handleMouseLeave = useCallback(() => {
    setPosition({ x: 0, y: 0 })
  }, [])

  return (
    <motion.button
      ref={buttonRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: 'spring', stiffness: 240, damping: 18, mass: 0.1 }}
      whileTap={{ scale: 0.96 }}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        ...style,
      }}
      {...(props as any)}
    >
      {children}
    </motion.button>
  )
}
