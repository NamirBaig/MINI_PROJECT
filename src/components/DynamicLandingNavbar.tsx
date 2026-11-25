import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield,
  Menu,
  X,
  ArrowRight,
  Radio,
  Map,
  CheckSquare,
  Thermometer,
  LayoutDashboard,
  LogOut,
  UserPlus,
  Droplets,
  ChevronRight,
  Sparkles,
} from 'lucide-react'
import type { WeatherData } from '../hooks/useWeather'
import { playClickSound } from '../utils/audioFeedback'
import AnimatedWeatherBadge from './AnimatedWeatherBadge'

interface DynamicLandingNavbarProps {
  weatherData: WeatherData
  user: any
  onSignOut: () => void
  onOpenLifeline: () => void
  onGatedNav: (path: string, featureTitle: string) => void
}

export default function DynamicLandingNavbar({
  weatherData,
  user,
  onSignOut,
  onOpenLifeline,
  onGatedNav,
}: DynamicLandingNavbarProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  // Track window scroll to subtly compact the island
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close island on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const toggleExpand = () => {
    playClickSound()
    setIsExpanded((prev) => !prev)
  }

  const handleNavClick = (path: string, title: string) => {
    setIsExpanded(false)
    onGatedNav(path, title)
  }

  const floodColor =
    weatherData.floodRiskToday > 60
      ? '#FF3B30'
      : weatherData.floodRiskToday > 35
      ? '#FF9500'
      : '#34C759'

  const floodRiskText =
    weatherData.floodRiskToday > 60
      ? 'High Risk'
      : weatherData.floodRiskToday > 35
      ? 'Alert Watch'
      : 'Low Risk'

  return (
    <>
      {/* ─── Tap-outside backdrop for mobile expansion ─────────────── */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsExpanded(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 89,
              background: 'rgba(0, 0, 0, 0.22)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
            }}
          />
        )}
      </AnimatePresence>

      {/* ─── Apple Dynamic Island Floating Navigation Capsule ──────── */}
      <header
        style={{
          position: 'sticky',
          top: scrolled ? 10 : 16,
          zIndex: 90,
          padding: '0 12px',
          maxWidth: 1200,
          margin: '0 auto',
          width: '100%',
          boxSizing: 'border-box',
          transition: 'top 0.2s ease',
        }}
      >
        <motion.div
          layout
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          style={{
            background: 'rgba(255, 255, 255, 0.88)',
            backdropFilter: 'blur(30px) saturate(190%)',
            WebkitBackdropFilter: 'blur(30px) saturate(190%)',
            border: '0.5px solid rgba(60, 60, 67, 0.16)',
            borderRadius: isExpanded ? 26 : 9999,
            boxShadow: isExpanded
              ? '0 20px 48px -6px rgba(0, 0, 0, 0.14), 0 4px 16px rgba(0, 0, 0, 0.04)'
              : '0 8px 32px -4px rgba(0, 0, 0, 0.07), 0 2px 8px rgba(0, 0, 0, 0.03)',
            overflow: 'hidden',
          }}
        >
          {/* Main Top Bar Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 14px',
              minHeight: 46,
              boxSizing: 'border-box',
              gap: 8,
            }}
          >
            {/* Left: Brand Identity */}
            <Link
              to="/"
              onClick={() => {
                playClickSound()
                setIsExpanded(false)
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                textDecoration: 'none',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 9,
                  background: 'linear-gradient(135deg, #34C759 0%, #059669 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(52, 199, 89, 0.3)',
                  flexShrink: 0,
                }}
              >
                <Shield size={17} color="#FFFFFF" strokeWidth={2.4} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 800,
                    letterSpacing: -0.3,
                    color: '#000000',
                    lineHeight: 1.1,
                  }}
                >
                  SafeGround
                </span>
                <span
                  className="brand-subtitle"
                  style={{
                    fontSize: 9,
                    color: '#34C759',
                    fontWeight: 700,
                    letterSpacing: 0.5,
                  }}
                >
                  BENGALURU
                </span>
              </div>
            </Link>

            {/* Center: Desktop Nav Links (Hidden on mobile via CSS) */}
            <nav
              className="desktop-nav"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 18,
              }}
            >
              <button
                onClick={() => handleNavClick('/dashboard', 'Live Disaster Dashboard')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#1C1C1E',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '6px 10px',
                  borderRadius: 12,
                  transition: 'background 0.15s ease',
                }}
              >
                Dashboard
              </button>
              <button
                onClick={() => handleNavClick('/yelahanka', 'Yelahanka Flood Watch Hub')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#047857',
                  fontSize: 13.5,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                  padding: '6px 10px',
                  borderRadius: 12,
                }}
              >
                <Radio size={14} className="live-dot" /> Yelahanka Hub
              </button>
              <button
                onClick={() => handleNavClick('/risk-map', 'Safe Route Navigation')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#1C1C1E',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '6px 10px',
                  borderRadius: 12,
                }}
              >
                Risk Map
              </button>
              <button
                onClick={() => handleNavClick('/preparedness', 'Disaster Preparedness Plan')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#1C1C1E',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '6px 10px',
                  borderRadius: 12,
                }}
              >
                Preparedness
              </button>
              <button
                onClick={() => handleNavClick('/climate', 'Climate Archive')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#1C1C1E',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '6px 10px',
                  borderRadius: 12,
                }}
              >
                Climate
              </button>
            </nav>

            {/* Right: Actions & Island Expander */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                flexShrink: 0,
              }}
            >
              {/* Divyangjan Lifeline Button */}
              <motion.button
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  playClickSound()
                  onOpenLifeline()
                }}
                title="Divyangjan Inclusive Lifeline"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '5px 9px',
                  borderRadius: 18,
                  background: '#ECFDF5',
                  border: '0.5px solid #A7F3D0',
                  color: '#059669',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ fontSize: 13 }}>♿</span>
                <span className="lifeline-text">Lifeline</span>
              </motion.button>

              {/* Desktop Weather Pill */}
              <div className="desktop-nav">
                <AnimatedWeatherBadge
                  condition={weatherData.condition}
                  temp={weatherData.currentTemp}
                  size={15}
                  showConditionText={true}
                />
              </div>

              {/* Desktop Auth CTAs */}
              <div className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {user ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      onClick={() => handleNavClick('/dashboard', 'Disaster Dashboard')}
                      className="btn-shiny"
                      style={{
                        padding: '6px 14px',
                        fontSize: 12.5,
                        borderRadius: 16,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <span>Dashboard</span>
                      <ArrowRight size={13} />
                    </button>
                    <button
                      onClick={() => {
                        playClickSound()
                        onSignOut()
                      }}
                      title="Sign Out"
                      style={{
                        padding: '6px 10px',
                        borderRadius: 16,
                        background: '#FFF1F2',
                        border: '0.5px solid #FECDD3',
                        color: '#E11D48',
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      <LogOut size={12} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Link to="/auth?tab=login" onClick={() => playClickSound()} style={{ textDecoration: 'none' }}>
                      <button
                        style={{
                          padding: '6px 12px',
                          fontSize: 12.5,
                          borderRadius: 16,
                          background: '#FFFFFF',
                          border: '0.5px solid rgba(60, 60, 67, 0.2)',
                          color: '#000000',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Sign In
                      </button>
                    </Link>

                    <Link to="/auth?tab=signup" onClick={() => playClickSound()} style={{ textDecoration: 'none' }}>
                      <button
                        className="btn-shiny"
                        style={{
                          padding: '6px 13px',
                          fontSize: 12.5,
                          borderRadius: 16,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <UserPlus size={12} />
                        <span>Get Started</span>
                      </button>
                    </Link>
                  </div>
                )}
              </div>

              {/* Mobile Dynamic Island Menu Morphing Button */}
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={toggleExpand}
                className="mobile-island-trigger"
                aria-label={isExpanded ? 'Close navigation sheet' : 'Open dynamic island menu'}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 11,
                  background: isExpanded ? '#000000' : 'rgba(120, 120, 128, 0.1)',
                  border: 'none',
                  color: isExpanded ? '#FFFFFF' : '#000000',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'background 0.2s ease, color 0.2s ease',
                }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isExpanded ? (
                    <motion.div
                      key="close"
                      initial={{ rotate: -90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 90, opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <X size={17} strokeWidth={2.4} />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="menu"
                      initial={{ rotate: 90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: -90, opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <Menu size={17} strokeWidth={2.4} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>
          </div>

          {/* ─── MORPHING EXPANDED SHEET CONTENT (Dynamic Island Extension) ─── */}
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  borderTop: '0.5px solid rgba(60, 60, 67, 0.12)',
                  padding: '14px 14px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                {/* 1. Live Weather Status Capsule */}
                <div
                  style={{
                    background: '#F2F2F7',
                    borderRadius: 16,
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Droplets size={16} color="#007AFF" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#000000' }}>
                        {weatherData.currentTemp}°C • {weatherData.condition}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#8E8E93' }}>
                        Rainfall: {weatherData.rainfall24h}mm • Bengaluru Urban
                      </div>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: 10,
                      background: `${floodColor}15`,
                      color: floodColor,
                      border: `0.5px solid ${floodColor}40`,
                    }}
                  >
                    {floodRiskText}
                  </span>
                </div>

                {/* 2. Apple Control Center Navigation Tiles */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 8,
                  }}
                >
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleNavClick('/dashboard', 'Live Disaster Dashboard')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '12px 12px',
                      borderRadius: 16,
                      background: '#FFFFFF',
                      border: '0.5px solid rgba(60, 60, 67, 0.12)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 9,
                        background: '#EFF6FF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#007AFF',
                        flexShrink: 0,
                      }}
                    >
                      <LayoutDashboard size={17} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#000000' }}>Dashboard</div>
                      <div style={{ fontSize: 10, color: '#8E8E93' }}>Command center</div>
                    </div>
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleNavClick('/yelahanka', 'Yelahanka Flood Watch Hub')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '12px 12px',
                      borderRadius: 16,
                      background: '#FFFFFF',
                      border: '0.5px solid rgba(60, 60, 67, 0.12)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 9,
                        background: '#ECFDF5',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#34C759',
                        flexShrink: 0,
                      }}
                    >
                      <Radio size={17} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#000000' }}>Live Hub</div>
                      <div style={{ fontSize: 10, color: '#34C759', fontWeight: 600 }}>Yelahanka telemetry</div>
                    </div>
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleNavClick('/risk-map', 'Safe Route Navigation')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '12px 12px',
                      borderRadius: 16,
                      background: '#FFFFFF',
                      border: '0.5px solid rgba(60, 60, 67, 0.12)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 9,
                        background: '#FAF5FF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#AF52DE',
                        flexShrink: 0,
                      }}
                    >
                      <Map size={17} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#000000' }}>Risk Map</div>
                      <div style={{ fontSize: 10, color: '#8E8E93' }}>Safe turn-by-turn</div>
                    </div>
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleNavClick('/preparedness', 'Disaster Preparedness Plan')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '12px 12px',
                      borderRadius: 16,
                      background: '#FFFFFF',
                      border: '0.5px solid rgba(60, 60, 67, 0.12)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 9,
                        background: '#FFF8EB',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FF9500',
                        flexShrink: 0,
                      }}
                    >
                      <CheckSquare size={17} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#000000' }}>Preparedness</div>
                      <div style={{ fontSize: 10, color: '#8E8E93' }}>72h Go-bag kit</div>
                    </div>
                  </motion.button>
                </div>

                {/* 3. Climate Archive Full Tile */}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleNavClick('/climate', 'Climate Archive')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 16,
                    background: '#FFFFFF',
                    border: '0.5px solid rgba(60, 60, 67, 0.12)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 8,
                        background: '#F0FAFA',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#30B0C7',
                      }}
                    >
                      <Thermometer size={16} />
                    </div>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#000000' }}>Climate & Monsoon Archive</div>
                      <div style={{ fontSize: 10, color: '#8E8E93' }}>10-year historical rainfall radar</div>
                    </div>
                  </div>
                  <ChevronRight size={15} color="#8E8E93" />
                </motion.button>

                {/* 4. Divyangjan Lifeline Full Card */}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    playClickSound()
                    setIsExpanded(false)
                    onOpenLifeline()
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 16,
                    background: '#F0FDF4',
                    border: '0.5px solid #86EFAC',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 8,
                        background: '#DCFCE7',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 16,
                      }}
                    >
                      ♿
                    </div>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#166534' }}>
                        Divyangjan Inclusive Lifeline
                      </div>
                      <div style={{ fontSize: 10, color: '#15803D' }}>
                        Voice beacon, strobe SOS & wheelchair routing
                      </div>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 10,
                      background: '#16A34A',
                      color: '#FFFFFF',
                    }}
                  >
                    Open
                  </span>
                </motion.button>

                {/* 5. Mobile Auth Controls */}
                <div style={{ marginTop: 4 }}>
                  {user ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: '#F2F2F7',
                        padding: '10px 14px',
                        borderRadius: 16,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: '#000000' }}>
                          {user.email}
                        </div>
                        <div style={{ fontSize: 10, color: '#34C759', fontWeight: 600 }}>
                          Session Active
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          playClickSound()
                          setIsExpanded(false)
                          onSignOut()
                        }}
                        style={{
                          background: '#FFF1F2',
                          border: '0.5px solid #FECDD3',
                          color: '#E11D48',
                          padding: '6px 12px',
                          borderRadius: 12,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Sign Out
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <Link
                        to="/auth?tab=login"
                        onClick={() => {
                          playClickSound()
                          setIsExpanded(false)
                        }}
                        style={{ textDecoration: 'none' }}
                      >
                        <button
                          style={{
                            width: '100%',
                            padding: '11px',
                            borderRadius: 14,
                            background: '#FFFFFF',
                            border: '0.5px solid rgba(60, 60, 67, 0.2)',
                            color: '#000000',
                            fontSize: 13,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Sign In
                        </button>
                      </Link>

                      <Link
                        to="/auth?tab=signup"
                        onClick={() => {
                          playClickSound()
                          setIsExpanded(false)
                        }}
                        style={{ textDecoration: 'none' }}
                      >
                        <button
                          style={{
                            width: '100%',
                            padding: '11px',
                            borderRadius: 14,
                            background: 'linear-gradient(135deg, #34C759 0%, #059669 100%)',
                            border: 'none',
                            color: '#FFFFFF',
                            fontSize: 13,
                            fontWeight: 700,
                            cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(52, 199, 89, 0.35)',
                          }}
                        >
                          Get Started
                        </button>
                      </Link>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </header>
    </>
  )
}
