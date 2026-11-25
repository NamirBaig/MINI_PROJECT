import React, { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import {
  LayoutDashboard,
  Map,
  Radio,
  Thermometer,
  CheckSquare,
  Package,
  type LucideIcon,
} from 'lucide-react'
import { playClickSound } from '../utils/audioFeedback'
import { useAuth } from '../hooks/useAuth'

interface DockItemProps {
  mouseX: any
  path: string
  label: string
  icon: LucideIcon
  isActive: boolean
}

function MagnifiedDockItem({ mouseX, path, label, icon: Icon, isActive }: DockItemProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState(false)
  const centerCoord = useRef<number>(0)

  const measureCenter = () => {
    if (ref.current) {
      const bounds = ref.current.getBoundingClientRect()
      centerCoord.current = bounds.x + bounds.width / 2
    }
  }

  // Measure center once and update on resize - zero layout thrashing during mouse movements
  React.useEffect(() => {
    measureCenter()
    window.addEventListener('resize', measureCenter, { passive: true })
    return () => window.removeEventListener('resize', measureCenter)
  }, [])

  // Zero-lag distance calculation using in-memory center position
  const distance = useTransform(mouseX, (val: number) => {
    if (val === Infinity) return 1000
    if (!centerCoord.current) measureCenter()
    return val - centerCoord.current
  })

  // Smooth responsive spring with optimal damping
  const widthSync = useTransform(distance, [-120, 0, 120], [42, 60, 42])
  const width = useSpring(widthSync, { mass: 0.08, stiffness: 220, damping: 18 })

  return (
    <Link
      to={path}
      onClick={() => playClickSound()}
      style={{ textDecoration: 'none' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <motion.div
        ref={ref}
        style={{
          width,
          height: width,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}
      >
        {/* macOS Glass Tooltip */}
        <motion.div
          initial={{ opacity: 0, y: 8, scale: 0.9 }}
          animate={{
            opacity: hovered ? 1 : 0,
            y: hovered ? -36 : 8,
            scale: hovered ? 1 : 0.9,
          }}
          transition={{ duration: 0.15 }}
          style={{
            position: 'absolute',
            pointerEvents: 'none',
            background: 'rgba(255, 255, 255, 0.92)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '0.5px solid rgba(60, 60, 67, 0.15)',
            borderRadius: 8,
            padding: '3px 8px',
            fontSize: 11,
            fontWeight: 700,
            color: '#000000',
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)',
            zIndex: 100,
          }}
        >
          {label}
        </motion.div>

        {/* Squircle App Icon Container */}
        <motion.div
          whileTap={{ scale: 0.88, y: -4 }}
          style={{
            width: '84%',
            height: '84%',
            borderRadius: 12,
            background: isActive ? 'rgba(52, 199, 89, 0.15)' : '#FFFFFF',
            border: isActive ? '0.5px solid rgba(52, 199, 89, 0.4)' : '0.5px solid rgba(60, 60, 67, 0.12)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isActive ? '#34C759' : '#1C1C1E',
            transition: 'background 0.2s ease, border-color 0.2s ease',
          }}
        >
          <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
        </motion.div>

        {/* macOS Active Application Running Dot */}
        {isActive && (
          <span
            style={{
              position: 'absolute',
              bottom: 1,
              width: 4,
              height: 4,
              borderRadius: '50%',
              background: '#34C759',
              boxShadow: '0 0 6px rgba(52, 199, 89, 0.6)',
            }}
          />
        )}
      </motion.div>
    </Link>
  )
}

export default function MacOSDock() {
  const location = useLocation()
  const { currentRole } = useAuth()
  const isCitizen = currentRole === 'citizen'
  const mouseX = useMotionValue(Infinity)

  const dockNavItems = [
    { path: '/dashboard', label: 'Command Dashboard', icon: LayoutDashboard },
    { path: '/yelahanka', label: 'Yelahanka Live Hub', icon: Radio },
    { path: '/risk-map', label: 'Risk Map & Navigation', icon: Map },
    { path: '/climate', label: 'Climate Archive', icon: Thermometer },
    ...(isCitizen ? [{ path: '/preparedness', label: 'Family Go-Bag Plan', icon: CheckSquare }] : []),
    { path: '/resources', label: isCitizen ? 'Supplies & Shelters' : 'Logistics Command', icon: Package },
  ]

  return (
    <nav
      className="macos-dock"
      aria-label="macOS Interactive Magnifying Dock"
      onMouseMove={(e) => mouseX.set(e.clientX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      style={{
        position: 'fixed',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: 14,
        zIndex: 88,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: 6,
        padding: '6px 10px',
        background: 'rgba(255, 255, 255, 0.82)',
        backdropFilter: 'blur(30px) saturate(190%)',
        WebkitBackdropFilter: 'blur(30px) saturate(190%)',
        borderRadius: 22,
        border: '0.5px solid rgba(60, 60, 67, 0.18)',
        boxShadow: '0 16px 40px -4px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.04)',
        maxWidth: 'calc(100vw - 24px)',
        width: 'max-content',
        boxSizing: 'border-box',
        height: 56,
      }}
    >
      {dockNavItems.map(({ path, label, icon: Icon }) => (
        <MagnifiedDockItem
          key={path}
          mouseX={mouseX}
          path={path}
          label={label}
          icon={Icon}
          isActive={location.pathname === path}
        />
      ))}
    </nav>
  )
}
