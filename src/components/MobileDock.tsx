import React, { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  Map as MapIcon,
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

  // Optimistic path for zero-lag instant visual response on touchstart & sliding
  const [optimisticPath, setOptimisticPath] = useState<string>(location.pathname)

  // Map of button refs to track touch drag / sliding along the dock
  const itemRefs = useRef<globalThis.Map<string, HTMLButtonElement>>(new window.Map())
  const isDraggingRef = useRef(false)

  useEffect(() => {
    setOptimisticPath(location.pathname)
  }, [location.pathname])

  const dockNavItems = [
    { path: '/dashboard', label: 'Home', icon: LayoutDashboard },
    { path: '/yelahanka', label: 'Live Hub', icon: Radio, isLive: true },
    { path: '/risk-map', label: 'Risk Map', icon: MapIcon },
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

  // ─── Touch Slide / Drag Gesture Tracking (Zero-Lag 120fps) ────
  const cachedItems = useRef<Array<{ path: string; centerX: number; top: number; bottom: number }>>([])
  const rafId = useRef<number | null>(null)

  const cacheItemCoordinates = () => {
    const list: Array<{ path: string; centerX: number; top: number; bottom: number }> = []
    itemRefs.current.forEach((el, path) => {
      if (!el) return
      const rect = el.getBoundingClientRect()
      list.push({
        path,
        centerX: rect.left + rect.width / 2,
        top: rect.top,
        bottom: rect.bottom,
      })
    })
    cachedItems.current = list
  }

  const updateSliderOnPosition = (clientX: number, clientY: number) => {
    if (rafId.current) cancelAnimationFrame(rafId.current)
    rafId.current = requestAnimationFrame(() => {
      let closestPath = ''
      let minDistance = Infinity

      for (const item of cachedItems.current) {
        if (clientY >= item.top - 60 && clientY <= item.bottom + 60) {
          const dist = Math.abs(clientX - item.centerX)
          if (dist < minDistance) {
            minDistance = dist
            closestPath = item.path
          }
        }
      }

      if (closestPath && closestPath !== optimisticPath) {
        playClickSound()
        setOptimisticPath(closestPath)
        prefetchRoute(closestPath)
      }
    })
  }

  const handleTouchStart = (e: React.TouchEvent, path: string) => {
    isDraggingRef.current = true
    cacheItemCoordinates()
    playClickSound()
    setOptimisticPath(path)
    prefetchRoute(path)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingRef.current || !e.touches || e.touches.length === 0) return
    const touch = e.touches[0]
    updateSliderOnPosition(touch.clientX, touch.clientY)
  }

  const handleTouchEnd = () => {
    if (!isDraggingRef.current) return
    isDraggingRef.current = false
    if (rafId.current) cancelAnimationFrame(rafId.current)
    if (optimisticPath && optimisticPath !== location.pathname) {
      handleSelectTab(optimisticPath)
    }
  }

  // Pointer event support for desktop touch emulation / mouse dragging
  const handlePointerDown = (e: React.PointerEvent, path: string) => {
    isDraggingRef.current = true
    cacheItemCoordinates()
    playClickSound()
    setOptimisticPath(path)
    prefetchRoute(path)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return
    updateSliderOnPosition(e.clientX, e.clientY)
  }

  const handlePointerUp = () => {
    if (!isDraggingRef.current) return
    isDraggingRef.current = false
    if (optimisticPath && optimisticPath !== location.pathname) {
      handleSelectTab(optimisticPath)
    }
  }

  return (
    <nav
      className="mobile-dock"
      aria-label="iPhone Instagram Interactive Glass Dock"
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      style={{
        position: 'fixed',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: 16,
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        padding: '7px 10px',
        background: 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(36px) saturate(210%)',
        WebkitBackdropFilter: 'blur(36px) saturate(210%)',
        borderRadius: 34,
        border: '0.5px solid rgba(255, 255, 255, 0.95)',
        boxShadow: '0 20px 48px -6px rgba(0, 0, 0, 0.2), 0 4px 14px rgba(0, 0, 0, 0.06), inset 0 1px 1.5px rgba(255, 255, 255, 1)',
        maxWidth: 'calc(100vw - 16px)',
        width: 'max-content',
        boxSizing: 'border-box',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      {dockNavItems.map(({ path, label, icon: Icon, isLive }) => {
        const isActive = (optimisticPath || location.pathname) === path

        return (
          <button
            key={path}
            ref={(el) => {
              if (el) itemRefs.current.set(path, el)
              else itemRefs.current.delete(path)
            }}
            type="button"
            onClick={() => handleSelectTab(path)}
            onTouchStart={(e) => handleTouchStart(e, path)}
            onPointerDown={(e) => handlePointerDown(e, path)}
            className="mobile-dock-item"
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: isActive ? 8 : 0,
              padding: isActive ? '9px 17px' : '9px 13px',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              outline: 'none',
              borderRadius: 24,
              userSelect: 'none',
              WebkitUserSelect: 'none',
              touchAction: 'none',
              WebkitTapHighlightColor: 'transparent',
              transition: 'padding 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            {/* ─── iPhone Frosted Glass Slider (Slides dynamically between tabs) ─── */}
            {isActive && (
              <motion.div
                layoutId="instaGlassSlider"
                transition={{
                  type: 'spring',
                  stiffness: 450,
                  damping: 32,
                  mass: 0.55,
                }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 24,
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.18) 0%, rgba(5, 150, 105, 0.1) 100%)',
                  border: '0.5px solid rgba(16, 185, 129, 0.4)',
                  boxShadow: '0 3px 12px rgba(16, 185, 129, 0.22), inset 0 1px 1.5px rgba(255, 255, 255, 0.95)',
                  zIndex: 0,
                }}
              />
            )}

            {/* ─── Icon with Expanding / Pop Spring Animation ─── */}
            <motion.div
              animate={{
                scale: isActive ? [1, 1.25, 1] : 1,
                y: isActive ? [0, -2, 0] : 0,
              }}
              transition={{
                duration: 0.32,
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
              <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />

              {/* Pulsing Emerald Dot on Live Hub */}
              {isLive && (
                <span
                  style={{
                    position: 'absolute',
                    top: -1,
                    right: -3,
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    backgroundColor: '#10B981',
                    boxShadow: '0 0 7px rgba(16, 185, 129, 0.9)',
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
                    stiffness: 450,
                    damping: 32,
                    mass: 0.55,
                  }}
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    fontSize: 12.5,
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
