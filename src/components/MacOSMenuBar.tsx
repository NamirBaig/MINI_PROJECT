import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield,
  Sliders,
  Clock,
  Radio,
  Wifi,
  Sparkles,
  ChevronDown,
  LogOut,
  RefreshCw,
  HelpCircle,
  FileText,
  Activity,
  Layers,
} from 'lucide-react'
import { playClickSound, playAlertSound } from '../utils/audioFeedback'
import type { WeatherData } from '../hooks/useWeather'
import { AnimatedWeatherIcon } from './AnimatedWeatherBadge'
import DivyangjanLifelineModal from './DivyangjanLifelineModal'
import MacOSControlCenter from './MacOSControlCenter'
import { getActiveLifelineEvents, subscribeToLifelineEvents } from '../services/divyangjanService'
import { useToast } from '../context/ToastContext'

interface MacOSMenuBarProps {
  user: any
  onSignOut: () => void
  weather: WeatherData
}

export default function MacOSMenuBar({ user, onSignOut, weather }: MacOSMenuBarProps) {
  const toast = useToast()
  const [timeStr, setTimeStr] = useState<string>('')
  const [appleMenuOpen, setAppleMenuOpen] = useState(false)
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [controlCenterOpen, setControlCenterOpen] = useState(false)
  const [lifelineOpen, setLifelineOpen] = useState(false)
  const [activeLifelineCount, setActiveLifelineCount] = useState<number>(() => getActiveLifelineEvents().length)

  useEffect(() => {
    setActiveLifelineCount(getActiveLifelineEvents().length)
    const unsub = subscribeToLifelineEvents(() => {
      setActiveLifelineCount(getActiveLifelineEvents().length)
    })
    return () => unsub()
  }, [])

  // Real-time ticking macOS formatted clock (e.g. "Wed Nov 25  15:30:45 IST")
  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      const dayName = now.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short' })
      const monthName = now.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', month: 'short' })
      const dayNum = now.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric' })
      const timePart = now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
      setTimeStr(`${dayName} ${monthName} ${dayNum}  ${timePart} IST`)
    }
    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  // Close menus on outside click or escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAppleMenuOpen(false)
        setActiveMenu(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const displayName = user?.user_metadata?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Resident'
  const isAuthority = user?.user_metadata?.role === 'authority' || user?.user_metadata?.role === 'commander'

  return (
    <>
      <header
        className="macos-menubar"
        style={{
          height: '32px',
          width: '100%',
          maxWidth: '100vw',
          background: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(30px) saturate(190%)',
          WebkitBackdropFilter: 'blur(30px) saturate(190%)',
          borderBottom: '0.5px solid rgba(60, 60, 67, 0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 12px',
          position: 'sticky',
          top: 0,
          zIndex: 95,
          fontSize: '12px',
          color: '#000000',
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
          userSelect: 'none',
          boxSizing: 'border-box',
        }}
      >
        {/* ─── Left: Apple Logo & Application Menus ────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* Apple / SafeGround  Menu Button */}
          <div style={{ position: 'relative' }}>
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                playClickSound()
                setAppleMenuOpen((prev) => !prev)
                setActiveMenu(null)
              }}
              style={{
                background: appleMenuOpen ? 'rgba(0, 0, 0, 0.08)' : 'transparent',
                border: 'none',
                borderRadius: 5,
                padding: '3px 7px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                color: '#000000',
              }}
            >
              <div
                style={{
                  width: 17,
                  height: 17,
                  borderRadius: 4,
                  background: 'linear-gradient(135deg, #34C759 0%, #059669 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                }}
              >
                <Shield size={11} strokeWidth={2.6} />
              </div>
            </motion.button>

            {/* Apple  Dropdown Menu */}
            <AnimatePresence>
              {appleMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.12 }}
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    marginTop: 4,
                    width: 220,
                    background: 'rgba(255, 255, 255, 0.94)',
                    backdropFilter: 'blur(35px) saturate(200%)',
                    WebkitBackdropFilter: 'blur(35px) saturate(200%)',
                    border: '0.5px solid rgba(60, 60, 67, 0.18)',
                    borderRadius: 10,
                    boxShadow: '0 12px 30px rgba(0, 0, 0, 0.15)',
                    padding: '4px',
                    zIndex: 100,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                  }}
                >
                  <button
                    onClick={() => {
                      playClickSound()
                      setAppleMenuOpen(false)
                      toast.info('SafeGround Bengaluru', 'macOS Edition v2.4 (Sequoia Build) • Built for Greater Bengaluru Disaster Command')
                    }}
                    className="macos-menu-item"
                  >
                    <span>About SafeGround Bengaluru</span>
                  </button>

                  <div style={{ height: 1, background: 'rgba(60, 60, 67, 0.12)', margin: '3px 6px' }} />

                  <button
                    onClick={() => {
                      playClickSound()
                      setAppleMenuOpen(false)
                      setControlCenterOpen(true)
                    }}
                    className="macos-menu-item"
                  >
                    <span>System Settings & Telemetry...</span>
                  </button>

                  <button
                    onClick={() => {
                      playClickSound()
                      setAppleMenuOpen(false)
                      toast.info('Emergency Manual', 'Opening BBMP & NDRF Standard Operating Procedures 2026.')
                      window.open('https://bbmp.gov.in', '_blank')
                    }}
                    className="macos-menu-item"
                  >
                    <span>Emergency Protocol Manual</span>
                  </button>

                  <button
                    onClick={() => {
                      playClickSound()
                      setAppleMenuOpen(false)
                      toast.success('Telemetry Synchronized', 'Reloaded 19 KSNDMC weather stations across Bengaluru.')
                    }}
                    className="macos-menu-item"
                  >
                    <span>Force Reload Sensors</span>
                    <span style={{ fontSize: 10, color: '#8E8E93' }}>⌘R</span>
                  </button>

                  <div style={{ height: 1, background: 'rgba(60, 60, 67, 0.12)', margin: '3px 6px' }} />

                  <button
                    onClick={() => {
                      playClickSound()
                      setAppleMenuOpen(false)
                      onSignOut()
                    }}
                    className="macos-menu-item"
                    style={{ color: '#E11D48' }}
                  >
                    <span>Exit Session / Sign Out</span>
                    <span style={{ fontSize: 10 }}>⇧⌘Q</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Active App Title */}
          <span style={{ fontWeight: 800, padding: '3px 8px', fontSize: 12.5, letterSpacing: -0.2 }}>
            SafeGround
          </span>

          {/* Menus: File | Telemetry | Zones | View | Window | Help */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {[
              { id: 'file', label: 'File' },
              { id: 'telemetry', label: 'Telemetry' },
              { id: 'zones', label: 'Zones' },
              { id: 'view', label: 'View' },
              { id: 'help', label: 'Help' },
            ].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => {
                  playClickSound()
                  setAppleMenuOpen(false)
                  setActiveMenu(activeMenu === id ? null : id)
                  if (id === 'telemetry') {
                    toast.info('Telemetry Feed', 'Open-Meteo & KSNDMC Hydro-Grid: 19 stations streaming.')
                  } else if (id === 'zones') {
                    toast.info('Bengaluru Zones', 'Monitoring Yelahanka, Mahadevapura, Bommanahalli, and East zones.')
                  } else if (id === 'view') {
                    window.dispatchEvent(new CustomEvent('toggle-sidebar'))
                  } else if (id === 'help') {
                    setLifelineOpen(true)
                  }
                }}
                className="macos-topbar-link"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ─── Right: macOS Status Bar Items ────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Telemetry Sensor Latency */}
          <div
            title="Real-time sensor mesh latency across Greater Bengaluru"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 11,
              fontWeight: 600,
              color: '#059669',
              padding: '2px 7px',
              borderRadius: 6,
              background: '#ECFDF5',
              border: '0.5px solid #A7F3D0',
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#059669',
                display: 'inline-block',
                animation: 'pulse 2s infinite ease-in-out',
              }}
            />
            <span>28ms • 19 Stations</span>
          </div>

          {/* Weather Widget */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 11,
              fontWeight: 600,
              color: '#1C1C1E',
            }}
          >
            <AnimatedWeatherIcon condition={weather?.condition || 'Rainy'} size={14} />
            <span>{weather?.currentTemp ?? 28}°C {weather?.condition || 'Rainy'}</span>
          </div>

          {/* Divyangjan Active Signal Alert Badge */}
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              playClickSound()
              setLifelineOpen(true)
            }}
            title="Divyangjan Inclusive Assistive Lifeline"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 7px',
              borderRadius: 6,
              background: activeLifelineCount > 0 ? '#FEF2F2' : '#F2F2F7',
              border: activeLifelineCount > 0 ? '0.5px solid #FECACA' : '0.5px solid rgba(60, 60, 67, 0.1)',
              color: activeLifelineCount > 0 ? '#DC2626' : '#000000',
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            <span style={{ fontSize: 12 }}>♿</span>
            {activeLifelineCount > 0 && (
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: '#DC2626',
                  display: 'inline-block',
                }}
              />
            )}
          </motion.button>

          {/* macOS Control Center Trigger Icon */}
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              playClickSound()
              setAppleMenuOpen(false)
              setControlCenterOpen((prev) => !prev)
            }}
            title="macOS Control Center"
            style={{
              background: controlCenterOpen ? 'rgba(0, 122, 255, 0.15)' : 'transparent',
              border: 'none',
              borderRadius: 6,
              padding: '3px 6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              color: controlCenterOpen ? '#007AFF' : '#000000',
              transition: 'all 0.12s ease',
            }}
          >
            <Sliders size={13} strokeWidth={2.4} />
          </motion.button>

          {/* macOS Digital Clock */}
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              color: '#000000',
              letterSpacing: 0.2,
              padding: '2px 6px',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {timeStr || 'Wed Nov 25  15:30 IST'}
          </div>

          {/* User Profile Pill */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              background: 'rgba(120, 120, 128, 0.08)',
              padding: '2px 6px',
              borderRadius: 6,
              fontSize: 10.5,
              fontWeight: 700,
            }}
          >
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: '50%',
                background: isAuthority ? '#007AFF' : '#34C759',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 9,
                fontWeight: 800,
              }}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>
            <span>{displayName}</span>
          </div>
        </div>
      </header>

      {/* macOS Control Center Popover */}
      <MacOSControlCenter
        isOpen={controlCenterOpen}
        onClose={() => setControlCenterOpen(false)}
        onOpenLifeline={() => setLifelineOpen(true)}
      />

      {/* Divyangjan Assistive Suite Modal */}
      <DivyangjanLifelineModal
        isOpen={lifelineOpen}
        onClose={() => setLifelineOpen(false)}
      />
    </>
  )
}
