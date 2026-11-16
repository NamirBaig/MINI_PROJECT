import React, { useState, useEffect, useRef } from 'react'

interface CountUpProps {
  to: number
  from?: number
  duration?: number
  decimals?: number
  separator?: string
  prefix?: string
  suffix?: string
  className?: string
  style?: React.CSSProperties
}

export default function CountUp({
  to,
  from = 0,
  duration = 1.8,
  decimals = 0,
  separator = ',',
  prefix = '',
  suffix = '',
  className = '',
  style = {},
}: CountUpProps) {
  const [count, setCount] = useState<number>(from)
  const countRef = useRef<number>(from)
  const startTimeRef = useRef<number | null>(null)
  const animFrameRef = useRef<number | null>(null)

  useEffect(() => {
    startTimeRef.current = null

    const easeOutExpo = (t: number): number => {
      return t === 1 ? 1 : 1 - Math.pow(2, -10 * t)
    }

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp
      const elapsed = (timestamp - startTimeRef.current) / 1000
      const progress = Math.min(elapsed / duration, 1)
      const currentVal = from + (to - from) * easeOutExpo(progress)

      setCount(currentVal)
      countRef.current = currentVal

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate)
      } else {
        setCount(to)
      }
    }

    animFrameRef.current = requestAnimationFrame(animate)

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [to, from, duration])

  const formatNumber = (num: number) => {
    const fixed = num.toFixed(decimals)
    const [intPart, decPart] = fixed.split('.')
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator)
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt
  }

  return (
    <span className={`inline-block tabular-nums font-bold ${className}`} style={{ fontVariantNumeric: 'tabular-nums', ...style }}>
      {prefix}
      {formatNumber(count)}
      {suffix}
    </span>
  )
}
