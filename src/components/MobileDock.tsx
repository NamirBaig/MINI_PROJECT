import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  Map,
  Radio,
  Thermometer,
  CheckSquare,
  Package,
} from 'lucide-react'
import { playClickSound } from '../utils/audioFeedback'
import { useAuth } from '../hooks/useAuth'

// Route-level preloader for true instant 0ms transitions
const prefetchRoute = (path: string) => {
  try {
    switch (path) {
      case '/dashboard':
        import('../pages/Dashboard')
        break
      case '/yelahanka':
        import('../pages/YelahankaHub')
        break
      case '/risk-map':
        import('../pages/RiskMap')
        break
      case '/climate':
        import('../pages/Climate')
        break
      case '/preparedness':
        import('../pages/Preparedness')
        break
      case '/resources':
        import('../pages/Resources')
        break
      default:
        break
    }
  } catch (e) {
    // Ignore prefetch errors
  }
}

export default function MobileDock() {
  const location = useLocation()
  const navigate = useNavigate()
  const { currentRole } = useAuth()
  const isCitizen = currentRole === 'citizen'

  // Optimistic path for zero-lag instant visual response on touchstart
  const [optimisticPath, setOptimisticPath] = useState<string>(location.pathname)

  useEffect(() => {
    setOptimisticPath(location.pathname)
  }, [location.pathname])

  const dockNavItems = [
    { path: '/dashboard', label: 'Home', icon: LayoutDashboard },
    { path: '/yelahanka', label: 'Live Hub', icon: Radio, isLive: true },
    { path: '/risk-map', label: 'Risk Map', icon: Map },
    { path: '/climate', label: 'Climate', icon: Thermometer },
    ...(isCitizen ? [{ path: '/preparedness', label: 'Go-Bag', icon: CheckSquare }] : []),
    { path: '/resources', label: isCitizen ? 'Supplies' : 'Logistics', icon: Package },
  ]

  const handleSelectTab = (path: string) => {
    playClickSound()
    setOptimisticPath(path)
    prefetchRoute(path)

    // Instant seamless navigation
    navigate(path)

    // Reset scroll smoothly
    const mainEl = document.querySelector('.app-main-content')
    if (mainEl) mainEl.scrollTop = 0
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  const handlePointerDown = (path: string) => {
    // Ultra-fast response on first touch: start slider gliding immediately!
    playClickSound()
    setOptimisticPath(path)
    prefetchRoute(path)
  }

  return (
    <nav
      className="mobile-dock"
      aria-label="iPhone Instagram Quick Dock"
      style={{
        position: 'fixed',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: 12,
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        padding: '5px 7px',
        background: 'rgba(255, 255, 255, 0.82)',
        backdropFilter: 'blur(32px) saturate(210%)',
        WebkitBackdropFilter: 'blur(32px) saturate(210%)',
        borderRadius: 30,
        border: '0.5px solid rgba(255, 255, 255, 0.9)',
        boxShadow: '0 16px 42px -6px rgba(0, 0, 0, 0.16), 0 3px 12px rgba(0, 0, 0, 0.05), inset 0 1px 1.5px rgba(255, 255, 255, 0.95)',
        maxWidth: 'calc(100vw - 20px)',
        width: 'max-content',
        boxSizing: 'border-box',
        touchAction: 'manipulation',
      }}
    >
      {dockNavItems.map(({ path, label, icon: Icon, isLive }) => {
        const isActive = (optimisticPath || location.pathname) === path

        return (
          <button
            key={path}
            type="button"
            onClick={() => handleSelectTab(path)}
            onPointerDown={() => handlePointerDown(path)}
            onTouchStart={() => handlePointerDown(path)}
            className="mobile-dock-item"
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: isActive ? 6 : 0,
              padding: isActive ? '7px 13px' : '7px 10px',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              outline: 'none',
              borderRadius: 22,
              userSelect: 'none',
              WebkitUserSelect: 'none',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            {/* ─── iPhone Frosted Glass Slider ─── */}
            {isActive && (
              <motion.div
                layoutId="instaGlassSlider"
                transition={{
                  type: 'spring',
                  stiffness: 460,
                  damping: 34,
                  mass: 0.55,
                }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 22,
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.16) 0%, rgba(5, 150, 105, 0.09) 100%)',
                  border: '0.5px solid rgba(16, 185, 129, 0.35)',
                  boxShadow: '0 2px 10px rgba(16, 185, 129, 0.18), inset 0 1px 1.5px rgba(255, 255, 255, 0.9)',
                  zIndex: 0,
                }}
              />
            )}

            {/* ─── Icon with Expanding / Pop Spring Animation ─── */}
            <motion.div
              animate={{
                scale: isActive ? [1, 1.24, 1] : 1,
                y: isActive ? [0, -2, 0] : 0,
              }}
              transition={{
                duration: 0.34,
                ease: 'easeOut',
              }}
              style={{
                position: 'relative',
                zIndex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isActive ? '#059669' : '#8E8E93',
              }}
            >
              <Icon size={19} strokeWidth={isActive ? 2.4 : 1.9} />

              {/* Pulsing Emerald Dot on Live Hub */}
              {isLive && (
                <span
                  style={{
                    position: 'absolute',
                    top: -1,
                    right: -2,
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    backgroundColor: '#10B981',
                    boxShadow: '0 0 6px rgba(16, 185, 129, 0.8)',
                  }}
                />
              )}
            </motion.div>

            {/* ─── Expanding Active Label (Instagram dynamic tab style) ─── */}
            <AnimatePresence initial={false}>
              {isActive && (
                <motion.span
                  initial={{ opacity: 0, width: 0, x: -6 }}
                  animate={{ opacity: 1, width: 'auto', x: 0 }}
                  exit={{ opacity: 0, width: 0, x: -6 }}
                  transition={{
                    type: 'spring',
                    stiffness: 460,
                    damping: 34,
                    mass: 0.55,
                  }}
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#059669',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    letterSpacing: 0.15,
                    lineHeight: 1,
                    display: 'inline-block',
                  }}
                >
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        )
      })}
    </nav>
  )
}
