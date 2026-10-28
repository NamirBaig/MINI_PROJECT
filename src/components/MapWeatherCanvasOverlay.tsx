import React, { useEffect, useRef } from 'react'

export type WeatherOverlayMode = 'rain' | 'storm' | 'clouds' | 'wind' | 'sunny' | 'night'
export type WeatherIntensity = 'light' | 'moderate' | 'heavy'

interface MapWeatherCanvasOverlayProps {
  mode: WeatherOverlayMode
  intensity?: WeatherIntensity
  className?: string
}

interface Raindrop {
  x: number
  y: number
  length: number
  speed: number
  opacity: number
  thickness: number
}

interface SplashRipple {
  x: number
  y: number
  radius: number
  maxRadius: number
  opacity: number
  growthRate: number
  color: string
}

interface CloudPuff {
  x: number
  y: number
  radius: number
  speedX: number
  speedY: number
  opacity: number
  baseOpacity: number
}

interface WindStreamline {
  points: { x: number; y: number }[]
  speed: number
  length: number
  currentOffset: number
  opacity: number
  width: number
}

interface SunDustMote {
  x: number
  y: number
  radius: number
  speedY: number
  speedX: number
  opacity: number
  pulseSpeed: number
  phase: number
}

interface StarMote {
  x: number
  y: number
  radius: number
  twinkleSpeed: number
  phase: number
}

export default function MapWeatherCanvasOverlay({
  mode,
  intensity = 'moderate',
  className = '',
}: MapWeatherCanvasOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animFrameIdRef = useRef<number | null>(null)

  // Simulation Entities Ref
  const raindropsRef = useRef<Raindrop[]>([])
  const ripplesRef = useRef<SplashRipple[]>([])
  const cloudsRef = useRef<CloudPuff[]>([])
  const windStreamsRef = useRef<WindStreamline[]>([])
  const sunDustRef = useRef<SunDustMote[]>([])
  const starsRef = useRef<StarMote[]>([])
  const lightningFlashRef = useRef<{ active: boolean; opacity: number; timer: number }>({
    active: false,
    opacity: 0,
    timer: 0,
  })

  // Multiplier from intensity
  const countMultiplier = intensity === 'light' ? 0.6 : intensity === 'heavy' ? 1.5 : 1.0

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth)
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight)

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return
      width = canvas.width = canvas.parentElement.clientWidth
      height = canvas.height = canvas.parentElement.clientHeight
      initEntities(width, height)
    }

    const initEntities = (w: number, h: number) => {
      // 1. Raindrops
      const dropCount = Math.floor(95 * countMultiplier)
      raindropsRef.current = Array.from({ length: dropCount }, () => ({
        x: Math.random() * (w + 200) - 100,
        y: Math.random() * h,
        length: 12 + Math.random() * 18,
        speed: 9 + Math.random() * 11,
        opacity: 0.35 + Math.random() * 0.45,
        thickness: 1.0 + Math.random() * 1.2,
      }))
      ripplesRef.current = []

      // 2. Clouds
      const cloudCount = Math.floor(14 * countMultiplier)
      cloudsRef.current = Array.from({ length: cloudCount }, () => ({
        x: Math.random() * (w + 400) - 200,
        y: Math.random() * (h * 0.9),
        radius: 120 + Math.random() * 180,
        speedX: 0.35 + Math.random() * 0.55,
        speedY: (Math.random() - 0.5) * 0.1,
        opacity: 0.14 + Math.random() * 0.16,
        baseOpacity: 0.14 + Math.random() * 0.16,
      }))

      // 3. Wind Streamlines
      const streamCount = Math.floor(22 * countMultiplier)
      windStreamsRef.current = Array.from({ length: streamCount }, () => {
        const startX = Math.random() * (w + 300) - 150
        const startY = Math.random() * h
        const length = 180 + Math.random() * 220
        const points = []
        const segments = 12
        const curvature = (Math.random() - 0.5) * 60

        for (let i = 0; i <= segments; i++) {
          const t = i / segments
          const px = startX + t * length
          // Gentle sine wave curve for natural airflow
          const py = startY + Math.sin(t * Math.PI) * curvature
          points.push({ x: px, y: py })
        }

        return {
          points,
          speed: 1.8 + Math.random() * 2.2,
          length,
          currentOffset: Math.random() * length,
          opacity: 0.3 + Math.random() * 0.4,
          width: 1.2 + Math.random() * 1.5,
        }
      })

      // 4. Sun Dust Motes
      sunDustRef.current = Array.from({ length: 45 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        radius: 2 + Math.random() * 3.5,
        speedY: -0.3 - Math.random() * 0.4,
        speedX: (Math.random() - 0.5) * 0.4,
        opacity: 0.25 + Math.random() * 0.5,
        pulseSpeed: 0.02 + Math.random() * 0.03,
        phase: Math.random() * Math.PI * 2,
      }))

      // 5. Stars for Night
      starsRef.current = Array.from({ length: 65 }, () => ({
        x: Math.random() * w,
        y: Math.random() * (h * 0.75),
        radius: 1 + Math.random() * 2.2,
        twinkleSpeed: 0.02 + Math.random() * 0.04,
        phase: Math.random() * Math.PI * 2,
      }))
    }

    initEntities(width, height)
    window.addEventListener('resize', handleResize)

    // ─── Animation Loop (60 FPS) ───────────────────────────
    const render = () => {
      ctx.clearRect(0, 0, width, height)

      // ── MODE: RAIN OR STORM ──
      if (mode === 'rain' || mode === 'storm') {
        const isStorm = mode === 'storm'
        const rainAngle = 0.22 // ~13 degrees tilt

        // Lightning Sheet Flash for Storm Mode
        if (isStorm) {
          const flash = lightningFlashRef.current
          flash.timer++
          // Random flash every 160-320 frames
          if (flash.timer > 180 && Math.random() < 0.015) {
            flash.active = true
            flash.opacity = 0.35 + Math.random() * 0.3
            flash.timer = 0
          }
          if (flash.active) {
            ctx.fillStyle = `rgba(224, 231, 255, ${flash.opacity})`
            ctx.fillRect(0, 0, width, height)
            flash.opacity -= 0.04
            if (flash.opacity <= 0) {
              flash.active = false
            }
          }
        }

        // Draw Ambient Rain Atmospheric Vignette Tint
        ctx.fillStyle = isStorm
          ? 'rgba(15, 23, 42, 0.22)'
          : 'rgba(14, 165, 233, 0.08)'
        ctx.fillRect(0, 0, width, height)

        // Draw Raindrops
        const drops = raindropsRef.current
        for (let i = 0; i < drops.length; i++) {
          const d = drops[i]
          d.y += d.speed
          d.x += d.speed * rainAngle

          // Check for ground impact splash
          if (d.y > height) {
            d.y = -d.length - Math.random() * 50
            d.x = Math.random() * (width + 150) - 50

            // 45% chance to spawn water ripple on impact
            if (ripplesRef.current.length < 50 && Math.random() < 0.45) {
              ripplesRef.current.push({
                x: d.x,
                y: height - 10 - Math.random() * (height * 0.85),
                radius: 2,
                maxRadius: 16 + Math.random() * 18,
                opacity: 0.55,
                growthRate: 0.6 + Math.random() * 0.5,
                color: isStorm ? '#A5B4FC' : '#38BDF8',
              })
            }
          }

          // Render angled rain streak
          ctx.beginPath()
          ctx.moveTo(d.x, d.y)
          ctx.lineTo(d.x + d.length * rainAngle, d.y + d.length)
          ctx.strokeStyle = isStorm
            ? `rgba(199, 210, 254, ${d.opacity})`
            : `rgba(56, 189, 248, ${d.opacity})`
          ctx.lineWidth = d.thickness
          ctx.lineCap = 'round'
          ctx.stroke()
        }

        // Draw Expanding Concentric Splash Ripples
        const activeRipples = ripplesRef.current
        for (let i = activeRipples.length - 1; i >= 0; i--) {
          const r = activeRipples[i]
          r.radius += r.growthRate
          r.opacity -= 0.016

          if (r.opacity <= 0 || r.radius >= r.maxRadius) {
            activeRipples.splice(i, 1)
            continue
          }

          ctx.beginPath()
          // Leaflet perspective: slightly flattened oval for 3D ground projection
          ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.45, 0, 0, Math.PI * 2)
          ctx.strokeStyle = r.color === '#A5B4FC'
            ? `rgba(165, 180, 252, ${r.opacity})`
            : `rgba(56, 189, 248, ${r.opacity})`
          ctx.lineWidth = 1.2
          ctx.stroke()
        }
      }

      // ── MODE: CLOUDS / MIST ──
      if (mode === 'clouds') {
        const clouds = cloudsRef.current
        for (let i = 0; i < clouds.length; i++) {
          const c = clouds[i]
          c.x += c.speedX
          c.y += c.speedY

          if (c.x - c.radius > width) {
            c.x = -c.radius
            c.y = Math.random() * height
          }

          // Soft volumetric gradient puff
          const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.radius)
          grad.addColorStop(0, `rgba(255, 255, 255, ${c.opacity})`)
          grad.addColorStop(0.5, `rgba(241, 245, 249, ${c.opacity * 0.6})`)
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)')

          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // ── MODE: WIND STREAMLINES ──
      if (mode === 'wind') {
        // Soft mint/cyan ambient breeze hue
        ctx.fillStyle = 'rgba(6, 182, 212, 0.04)'
        ctx.fillRect(0, 0, width, height)

        const streams = windStreamsRef.current
        for (let i = 0; i < streams.length; i++) {
          const s = streams[i]
          s.currentOffset += s.speed
          if (s.currentOffset > s.length * 1.5) {
            s.currentOffset = 0
          }

          // Draw streamline with glowing particle head
          ctx.beginPath()
          const pts = s.points
          ctx.moveTo(pts[0].x, pts[0].y)
          for (let j = 1; j < pts.length; j++) {
            ctx.lineTo(pts[j].x, pts[j].y)
          }

          const grad = ctx.createLinearGradient(
            pts[0].x, pts[0].y,
            pts[pts.length - 1].x, pts[pts.length - 1].y
          )
          grad.addColorStop(0, 'rgba(52, 211, 153, 0)')
          grad.addColorStop(0.5, `rgba(56, 189, 248, ${s.opacity})`)
          grad.addColorStop(0.9, `rgba(167, 243, 208, ${s.opacity * 1.2})`)
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)')

          ctx.strokeStyle = grad
          ctx.lineWidth = s.width
          ctx.lineCap = 'round'
          ctx.stroke()

          // Animated particle point along the curve
          const progress = (s.currentOffset % s.length) / s.length
          const ptIndex = Math.min(
            Math.floor(progress * (pts.length - 1)),
            pts.length - 2
          )
          const p1 = pts[ptIndex]
          const p2 = pts[ptIndex + 1]
          const subT = (progress * (pts.length - 1)) - ptIndex
          const curX = p1.x + (p2.x - p1.x) * subT
          const curY = p1.y + (p2.y - p1.y) * subT

          ctx.beginPath()
          ctx.arc(curX, curY, 2.5, 0, Math.PI * 2)
          ctx.fillStyle = '#67E8F9'
          ctx.shadowColor = '#06B6D4'
          ctx.shadowBlur = 8
          ctx.fill()
          ctx.shadowBlur = 0
        }
      }

      // ── MODE: SUNNY / GOLDEN ──
      if (mode === 'sunny') {
        // Warm golden sun flare in top right
        const sunX = width - 40
        const sunY = 50
        const sunRadius = Math.max(width, height) * 0.75

        const sunGrad = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, sunRadius)
        sunGrad.addColorStop(0, 'rgba(253, 224, 71, 0.28)')
        sunGrad.addColorStop(0.3, 'rgba(251, 191, 36, 0.14)')
        sunGrad.addColorStop(0.7, 'rgba(245, 158, 11, 0.05)')
        sunGrad.addColorStop(1, 'rgba(245, 158, 11, 0)')

        ctx.fillStyle = sunGrad
        ctx.fillRect(0, 0, width, height)

        // Floating warm sun dust motes
        const motes = sunDustRef.current
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i]
          m.phase += m.pulseSpeed
          m.y += m.speedY
          m.x += m.speedX

          if (m.y < -10) {
            m.y = height + 10
            m.x = Math.random() * width
          }

          const currentOpacity = m.opacity * (0.6 + 0.4 * Math.sin(m.phase))
          ctx.beginPath()
          ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(253, 230, 138, ${currentOpacity})`
          ctx.shadowColor = '#FBBF24'
          ctx.shadowBlur = 6
          ctx.fill()
          ctx.shadowBlur = 0
        }
      }

      // ── MODE: NIGHT GLOW ──
      if (mode === 'night') {
        // Velvet midnight gradient
        const nightGrad = ctx.createLinearGradient(0, 0, 0, height)
        nightGrad.addColorStop(0, 'rgba(15, 23, 42, 0.45)')
        nightGrad.addColorStop(0.6, 'rgba(30, 27, 75, 0.35)')
        nightGrad.addColorStop(1, 'rgba(10, 15, 30, 0.45)')
        ctx.fillStyle = nightGrad
        ctx.fillRect(0, 0, width, height)

        // Twinkling stars
        const stars = starsRef.current
        for (let i = 0; i < stars.length; i++) {
          const st = stars[i]
          st.phase += st.twinkleSpeed
          const currentAlpha = 0.3 + 0.6 * Math.sin(st.phase)

          ctx.beginPath()
          ctx.arc(st.x, st.y, st.radius, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(248, 250, 252, ${currentAlpha})`
          ctx.shadowColor = '#E0E7FF'
          ctx.shadowBlur = 4
          ctx.fill()
          ctx.shadowBlur = 0
        }
      }

      animFrameIdRef.current = requestAnimationFrame(render)
    }

    render()

    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current)
      }
      window.removeEventListener('resize', handleResize)
    }
  }, [mode, countMultiplier])

  return (
    <canvas
      ref={canvasRef}
      className={`map-weather-canvas-overlay ${className}`}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 420, // Above leaflet tiles & vector lines, below interactive controls
      }}
    />
  )
}
