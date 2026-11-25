import React, { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShieldCheck, LayoutDashboard, Map, Thermometer,
  CheckSquare, Package, LogOut, ChevronRight,
  Bot, X, Sparkles, Send, Radio, Pin, PinOff, Menu
} from 'lucide-react'
import type { WeatherData } from '../hooks/useWeather'
import { useAuth } from '../hooks/useAuth'
import { playClickSound } from '../utils/audioFeedback'
import { AnimatedWeatherIcon, AnimatedWeatherBoxCanvas } from './AnimatedWeatherBadge'
import DivyangjanLifelineModal from './DivyangjanLifelineModal'

interface NavbarProps {
  user: any
  onSignOut: () => void
  weather: WeatherData
  currentPage?: string
}

const ADVISOR_PROMPTS = [
  { q: 'Why did Yelahanka flood recently?', a: 'Heavy localized rain of 157mm in 4 hours overwhelmed local drains. Lake Amanikere reached full capacity, causing water backflow into Kendriya Vihar and nearby low-lying streets.' },
  { q: 'Which roads in Bengaluru get waterlogged first?', a: 'Silk Board junction, Marathahalli bridge underpass, Hebbal flyover ramp, and Outer Ring Road near EcoSpace are the primary spots prone to quick water accumulation.' },
  { q: 'What should I pack in my emergency flood kit?', a: '• 3 days of drinking water & non-perishable food\n• Battery-powered torch & power bank\n• First aid kit, prescription medicines\n• Waterproof bag for important ID and property papers' },
  { q: 'Emergency numbers to call in Bengaluru', a: '• BBMP 24x7 Helpline: 1533 / 080-22221188\n• Emergency Police & Fire: 112\n• Karnataka Disaster Cell: 1070\n• Ambulance Service: 108' },
]

export default function Navbar({ user, onSignOut, weather }: NavbarProps) {
  const location = useLocation()
  const { currentRole } = useAuth()
  const [lifelineOpen, setLifelineOpen] = useState(false)
  const [advisorOpen, setAdvisorOpen] = useState(false)
  const [advisorInput, setAdvisorInput] = useState('')
  const [advisorMessages, setAdvisorMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string }>>([
    { sender: 'bot', text: 'Namaskara! I am your SafeGround Bengaluru Emergency Response Advisor. Choose a prompt or type below.' }
  ])

  // Hover & Drawer State: only reveal when hovering over the leftmost side
  const [isExpanded, setIsExpanded] = useState(false)
  const [isPinned, setIsPinned] = useState(false)
  const closeTimerRef = useRef<any>(null)

  const handleMouseEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    setIsExpanded(true)
  }

  const handleMouseLeave = () => {
    if (isPinned) return
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      setIsExpanded(false)
    }, 220)
  }

  // Global edge-hover listener: any time mouse is within 16px of left edge, slide in!
  useEffect(() => {
    let ticking = false
    const handleMouseMove = (e: MouseEvent) => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        if (e.clientX <= 16 && !isPinned) {
          handleMouseEnter()
        }
        ticking = false
      })
    }
    const handleToggle = () => {
      setIsExpanded(prev => !prev)
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    window.addEventListener('toggle-sidebar', handleToggle)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('toggle-sidebar', handleToggle)
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [isPinned])

  const handleNavClick = () => {
    playClickSound()
    if (!isPinned) {
      setIsExpanded(false)
    }
  }

  const isCitizen = currentRole === 'citizen'
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/yelahanka', label: 'Yelahanka Flood Hub', icon: Radio, isLive: true },
    { path: '/risk-map', label: 'Risk Map & Navigation', icon: Map },
    { path: '/climate', label: 'Climate Trends', icon: Thermometer },
    ...(isCitizen ? [{ path: '/preparedness', label: 'Preparedness Checklist', icon: CheckSquare }] : []),
    { path: '/resources', label: isCitizen ? 'Beds & Supplies' : 'Municipal Logistics', icon: Package },
  ]

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Resident'
  const roleTitle = user?.user_metadata?.role || (isCitizen ? 'Citizen' : 'Disaster Command')
  const initials = displayName.slice(0, 2).toUpperCase()

  const floodColor = weather.floodRiskToday > 60 ? '#DC2626' : weather.floodRiskToday > 35 ? '#D97706' : '#059669'

  const handleAskAdvisor = (prompt: { q: string; a: string }) => {
    playClickSound()
    setAdvisorMessages(prev => [
      ...prev,
      { sender: 'user', text: prompt.q },
      { sender: 'bot', text: prompt.a }
    ])
  }

  const handleCustomAdvisorSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!advisorInput.trim()) return
    playClickSound()
    const query = advisorInput.trim()
    setAdvisorInput('')

    let reply = `Regarding "${query}": BBMP Disaster Command recommends checking real-time telemetry on the Yelahanka Hub or contacting the 24x7 control room at 080-22221188 / 1533.`
    const qLower = query.toLowerCase()
    if (qLower.includes('phone') || qLower.includes('number') || qLower.includes('help') || qLower.includes('call')) {
      reply = 'Emergency Helplines: BBMP Control Room: 080-22221188 / 1533 | Police & Emergency: 112 | SDRF Karnataka: 1070 | Ambulance: 108'
    } else if (qLower.includes('lake') || qLower.includes('bellandur') || qLower.includes('varthur')) {
      reply = 'Bellandur and Varthur lakes are currently operating at 78% and 82% holding capacity with active monitoring by KSPCB and BBMP lake engineers.'
    } else if (qLower.includes('boat') || qLower.includes('rescue')) {
      reply = 'BBMP and NDRF maintain 28 motorized rescue boats stationed at Yelahanka Air Base and central fire stations for rapid deployment.'
    }

    setAdvisorMessages(prev => [
      ...prev,
      { sender: 'user', text: query },
      { sender: 'bot', text: reply }
    ])
  }

  return (
    <>
      {/* ─── Leftmost Edge Hover Detection Strip ─── */}
      <div
        className="leftmost-hover-trigger"
        onMouseEnter={handleMouseEnter}
        style={{
          position: 'fixed',
          left: 0,
          top: 42,
          bottom: 0,
          width: 22,
          zIndex: 92,
          display: 'flex',
          alignItems: 'center',
          cursor: 'pointer',
        }}
        title="Hover leftmost side to view navigation"
      >
        {!isExpanded && !isPinned && (
          <div
            style={{
              width: 5,
              height: 54,
              background: 'linear-gradient(180deg, #059669 0%, #10B981 100%)',
              borderRadius: '0 6px 6px 0',
              opacity: 0.65,
              boxShadow: '0 0 10px rgba(5, 150, 105, 0.45)',
              transition: 'all 0.2s ease',
            }}
          />
        )}
      </div>

      {/* ─── Backdrop overlay when drawer is open and unpinned ─── */}
      <AnimatePresence>
        {isExpanded && !isPinned && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setIsExpanded(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.25)',
              backdropFilter: 'blur(3px)',
              WebkitBackdropFilter: 'blur(3px)',
              zIndex: 98,
            }}
          />
        )}
      </AnimatePresence>

      {/* ─── Clean White Sidebar Drawer ────────── */}
      <motion.aside
        className="desktop-sidebar"
        initial={false}
        animate={{
          x: isExpanded || isPinned ? 0 : -300,
        }}
        transition={{ type: 'spring', damping: 28, stiffness: 260 }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{
          width: '290px',
          maxWidth: '85vw',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          background: '#FFFFFF',
          color: '#0F172A',
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid #E2E8F0',
          boxShadow: isExpanded || isPinned
            ? '6px 0 36px rgba(15, 23, 42, 0.16), 1px 0 4px rgba(15, 23, 42, 0.04)'
            : 'none',
          zIndex: 100,
          overflowY: 'auto',
          overflowX: 'hidden',
        }}
      >
        {/* Brand / Logo */}
        <div style={{ padding: '16px 18px 14px', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link
            to="/"
            onClick={handleNavClick}
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}
          >
            <div style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)',
            }}>
              <ShieldCheck size={19} color="#FFFFFF" strokeWidth={2.3} />
            </div>
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 800, letterSpacing: -0.3, color: '#0F172A', lineHeight: 1.1 }}>
                SafeGround
              </div>
              <div style={{ fontSize: 9, color: '#059669', letterSpacing: 0.5, marginTop: 2, fontWeight: 700 }}>
                BENGALURU RESILIENCE
              </div>
            </div>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Pin toggle button */}
            <motion.button
              whileHover={{ scale: 1.08, background: '#F1F5F9' }}
              whileTap={{ scale: 0.94 }}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                playClickSound()
                setIsPinned(p => !p)
              }}
              title={isPinned ? 'Unpin Sidebar' : 'Pin Sidebar'}
              style={{
                background: isPinned ? '#ECFDF5' : 'transparent',
                border: isPinned ? '1px solid #A7F3D0' : '1px solid transparent',
                borderRadius: 6,
                padding: '5px',
                cursor: 'pointer',
                color: isPinned ? '#059669' : '#94A3B8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isPinned ? <Pin size={14} /> : <PinOff size={14} />}
            </motion.button>

            {/* Close button for mobile accessibility */}
            <motion.button
              whileHover={{ scale: 1.08, background: '#FEE2E2' }}
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                playClickSound()
                setIsExpanded(false)
                setIsPinned(false)
              }}
              title="Close Navigation"
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 6,
                padding: '5px',
                cursor: 'pointer',
                color: '#64748B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={15} />
            </motion.button>
          </div>
        </div>

        {/* Live Weather Indicator Card */}
        <div style={{ padding: '14px 16px 8px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{
            position: 'relative',
            overflow: 'hidden',
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '10px 14px',
          }}>
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Bengaluru Live
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: '#059669',
                    display: 'inline-block',
                  }} />
                  <span style={{ fontSize: 10, color: '#059669', fontWeight: 600 }}>Active</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AnimatedWeatherIcon condition={weather.condition} size={22} />
                  <span style={{ fontSize: 20, fontWeight: 700, color: '#0F172A' }}>
                    {weather.currentTemp}°C
                  </span>
                </div>
                <div style={{ fontSize: 11, color: '#475569', textAlign: 'right' }}>
                  <div style={{ color: '#047857', fontWeight: 600 }}>{weather.condition}</div>
                  <div style={{ color: floodColor, fontWeight: 600 }}>
                    Risk: {weather.floodRiskToday}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav style={{ flex: 1, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto' }}>
          {navItems.map((item) => {
            const { path, label, icon: Icon } = item
            const isLive = (item as any).isLive
            const isActive = location.pathname === path
            return (
              <Link
                to={path}
                key={path}
                onClick={handleNavClick}
                style={{ textDecoration: 'none' }}
              >
                <motion.div
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.98 }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '9px 12px',
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? '#047857' : '#475569',
                    background: isActive ? '#ECFDF5' : 'transparent',
                    border: isActive ? '1px solid #A7F3D0' : '1px solid transparent',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon size={17} color={isActive ? '#059669' : '#64748B'} strokeWidth={isActive ? 2.3 : 1.8} />
                  <span style={{ flex: 1 }}>{label}</span>
                  {isLive && (
                    <span style={{
                      fontSize: 10,
                      fontWeight: 600,
                      padding: '2px 6px',
                      borderRadius: 10,
                      background: '#ECFDF5',
                      color: '#059669',
                      border: '1px solid #A7F3D0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}>
                      <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#059669' }} />
                      LIVE
                    </span>
                  )}
                  {isActive && !isLive && <ChevronRight size={14} color="#059669" />}
                </motion.div>
              </Link>
            )
          })}
        </nav>

        {/* Divyangjan Inclusive Lifeline Trigger */}
        <div style={{ padding: '0 12px 8px' }}>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              playClickSound()
              setLifelineOpen(true)
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              padding: '9px 12px',
              borderRadius: 8,
              border: '1px solid #A7F3D0',
              background: '#ECFDF5',
              color: '#065F46',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
            title="Inclusive Disaster Defense: Voice Guidance, Optical Strobe, LifeBeacon"
          >
            <span style={{ fontSize: 15 }}>♿</span>
            <span>Divyangjan Lifeline</span>
            <span style={{ marginLeft: 'auto', fontSize: 10, background: '#059669', color: '#FFFFFF', padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}>
              SOS
            </span>
          </motion.button>
        </div>

        {/* Response Advisor Trigger */}
        <div style={{ padding: '0 12px 12px' }}>
          <motion.button
            whileHover={{ scale: 1.02, background: '#F1F5F9' }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              playClickSound()
              setAdvisorOpen(true)
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              padding: '9px 12px',
              borderRadius: 8,
              border: '1px solid #E2E8F0',
              background: '#F8FAFC',
              color: '#1E293B',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'background 0.15s',
            }}
          >
            <Bot size={17} color="#059669" />
            <span>Response Advisor</span>
            <Sparkles size={13} style={{ marginLeft: 'auto', color: '#059669', opacity: 0.8 }} />
          </motion.button>
        </div>

        {/* User Profile & Sign Out Footer */}
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid #E2E8F0',
          background: '#F8FAFC',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}>
          <div style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: '#059669',
            color: '#FFFFFF',
            fontSize: 12,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            {initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#0F172A',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {displayName}
            </div>
            <div style={{
              display: 'inline-block',
              fontSize: 10,
              fontWeight: 600,
              color: '#047857',
              background: '#ECFDF5',
              padding: '1px 5px',
              borderRadius: 4,
              marginTop: 1,
              letterSpacing: 0.3,
            }}>
              {roleTitle}
            </div>
          </div>

          {/* Interactive Sign Out Button */}
          <motion.button
            whileHover={{ scale: 1.1, color: '#DC2626', background: '#FEE2E2' }}
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              playClickSound()
              onSignOut()
            }}
            title="Sign Out"
            style={{
              background: 'transparent',
              border: '1px solid #FECACA',
              borderRadius: 6,
              color: '#EF4444',
              cursor: 'pointer',
              padding: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s',
            }}
          >
            <LogOut size={14} />
          </motion.button>
        </div>
      </motion.aside>

      {/* ─── Response Advisor Modal ─────────────────────────── */}
      <AnimatePresence>
        {advisorOpen && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(8px)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: 16,
                width: '100%',
                maxWidth: 560,
                maxHeight: '85vh',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 20px 40px -10px rgba(15, 23, 42, 0.18)',
                color: '#0F172A',
                overflow: 'hidden',
              }}
            >
              {/* Modal Header */}
              <div style={{
                padding: '16px 20px',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: '#ECFDF5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#059669',
                  }}>
                    <Bot size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: '#0F172A' }}>Bengaluru Emergency Advisor</div>
                    <div style={{ fontSize: 11, color: '#64748B' }}>Verified BBMP Protocols & Drainage Data</div>
                  </div>
                </div>
                <button
                  onClick={() => setAdvisorOpen(false)}
                  style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 4 }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Chat Messages */}
              <div style={{ flex: 1, padding: '18px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {advisorMessages.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                      maxWidth: '85%',
                      padding: '10px 14px',
                      borderRadius: 12,
                      background: m.sender === 'user' ? '#059669' : '#F1F5F9',
                      color: m.sender === 'user' ? '#FFFFFF' : '#0F172A',
                      fontWeight: m.sender === 'user' ? 500 : 400,
                      fontSize: 13,
                      lineHeight: 1.5,
                      border: m.sender === 'user' ? 'none' : '1px solid #E2E8F0',
                      whiteSpace: 'pre-line',
                    }}
                  >
                    {m.text}
                  </div>
                ))}
              </div>

              {/* Preset Prompts */}
              <div style={{ padding: '10px 20px', borderTop: '1px solid #E2E8F0', background: '#F8FAFC' }}>
                <div style={{ fontSize: 11, color: '#64748B', marginBottom: 6, fontWeight: 600 }}>Common Questions:</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {ADVISOR_PROMPTS.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => handleAskAdvisor(p)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 16,
                        background: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        color: '#334155',
                        fontSize: 11,
                        cursor: 'pointer',
                        textAlign: 'left',
                        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
                      }}
                    >
                      {p.q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Input */}
              <form onSubmit={handleCustomAdvisorSend} style={{ padding: '12px 20px', display: 'flex', gap: 8, borderTop: '1px solid #E2E8F0' }}>
                <input
                  type="text"
                  placeholder="Ask advisor anything about flood safety or helplines..."
                  value={advisorInput}
                  onChange={e => setAdvisorInput(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    color: '#0F172A',
                    fontSize: 13,
                  }}
                />
                <button
                  type="submit"
                  style={{
                    background: '#059669',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: 8,
                    padding: '0 14px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 13,
                  }}
                >
                  <Send size={13} /> Send
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Divyangjan Inclusive Disaster Assistance Suite Modal */}
      <DivyangjanLifelineModal
        isOpen={lifelineOpen}
        onClose={() => setLifelineOpen(false)}
      />
    </>
  )
}
