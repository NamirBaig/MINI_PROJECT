import React, { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield,
  PhoneCall,
  Radio,
  ExternalLink,
  ChevronUp,
  MapPin,
  Clock,
  Waves,
  Sparkles,
  LifeBuoy,
  Building2,
  FileText,
  AlertTriangle,
  Lock,
  Compass,
  CheckCircle2,
  X,
  ChevronDown,
} from 'lucide-react'
import { playClickSound } from '../utils/audioFeedback'

interface SafeGroundFooterProps {
  onLifelineClick?: () => void
}

type MenuKey = 'hotlines' | 'ops' | 'tools' | 'affiliations' | null

export default function SafeGroundFooter({ onLifelineClick }: SafeGroundFooterProps = {}) {
  const [activeMenu, setActiveMenu] = useState<MenuKey>(null)
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // 100% Reliable Cross-Platform Smooth Scroll to Top
  const scrollToTop = () => {
    playClickSound()

    // 1. Scroll window
    window.scrollTo({ top: 0, behavior: 'smooth' })

    // 2. Scroll .app-main-content (which is the scroll container on desktop in App layout!)
    const mainEl = document.querySelector('.app-main-content')
    if (mainEl) {
      mainEl.scrollTo({ top: 0, behavior: 'smooth' })
      mainEl.scrollTop = 0
    }

    // 3. Scroll document root & body fallback
    document.documentElement.scrollTo({ top: 0, behavior: 'smooth' })
    document.documentElement.scrollTop = 0
    document.body.scrollTo({ top: 0, behavior: 'smooth' })
    document.body.scrollTop = 0
  }

  // Hover handlers with grace period so mouse can move into popover
  const handleMouseEnter = (key: MenuKey) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    setActiveMenu(key)
  }

  const handleMouseLeave = () => {
    closeTimerRef.current = setTimeout(() => {
      setActiveMenu(null)
    }, 220)
  }

  const handleToggleClick = (key: MenuKey, e: React.MouseEvent) => {
    e.stopPropagation()
    playClickSound()
    setActiveMenu(prev => (prev === key ? null : key))
  }

  // Click outside to close popovers on mobile / tap
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveMenu(null)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('touchstart', handleOutsideClick)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('touchstart', handleOutsideClick)
    }
  }, [])

  const emergencyNumbers = [
    { label: 'State Emergency (All-in-One)', num: '112', icon: PhoneCall, color: '#EF4444', desc: 'Police & Unified Disaster Dispatch' },
    { label: 'BBMP Flood Control Room', num: '1533', icon: Waves, color: '#0284C7', desc: 'Stormwater Drains & Inundation' },
    { label: 'BESCOM Power Hazard', num: '1912', icon: AlertTriangle, color: '#F59E0B', desc: 'Fallen Cables & Substation Shock' },
    { label: 'Arogya Kavacha Ambulance', num: '108', icon: LifeBuoy, color: '#10B981', desc: 'ALS / BLS Flood Medical Response' },
    { label: 'State Emergency Ops (SEOC)', num: '1070', icon: Building2, color: '#6366F1', desc: 'Karnataka Command Coordination' },
  ]

  const operationsLinks = [
    { title: 'Live Operations Cockpit', to: '/dashboard', icon: Compass, tag: 'Real-Time' },
    { title: 'Zone Risk & Flood Depth Map', to: '/risk-map', icon: MapPin, tag: 'Telemetry' },
    { title: 'Yelahanka Basin Command Hub', to: '/yelahanka', icon: Building2, tag: 'Command' },
    { title: '"What-If" Megaflood Simulator', to: '/simulation', icon: Waves, tag: 'Simulation' },
    { title: 'Citywide ICU Bed Availability', to: '/resources', icon: LifeBuoy, tag: 'Hospitals' },
  ]

  const safetyTools = [
    { title: '72-Hour Monsoon Go-Bag Checklist', to: '/preparedness', icon: Sparkles, tag: 'Checklist' },
    { title: 'Bengaluru Climate Resilience Trends', to: '/climate', icon: Clock, tag: 'Climate' },
    {
      title: '♿ Divyangjan Lifeline (Priority Dispatch)',
      action: () => {
        playClickSound()
        if (onLifelineClick) onLifelineClick()
        setActiveMenu(null)
      },
      icon: LifeBuoy,
      tag: 'Priority',
      highlight: true,
    },
    { title: '80G Tax-Exempt Relief Fund', desc: 'Direct citizen disaster assistance', tag: '80G Exemption' },
    { title: 'Offline SMS Beacon: +91 94808 15330', desc: 'Works without internet / cellular data', tag: 'Offline' },
  ]

  const affiliations = [
    { name: 'KSNDMC (GoK Monitoring Centre)', desc: 'Official Doppler radar & AWS precipitation grid' },
    { name: 'BBMP Stormwater Drain (SWD) Cell', desc: 'Canal sluice gates & primary drains maintenance' },
    { name: 'Bengaluru Traffic Police (BTP)', desc: 'Underpass flood closures & elevated flyover routing' },
    { name: 'NDRF 10th Battalion Regional Hub', desc: 'Pre-positioned motor rescue boats & water rescue' },
    { name: '256-Bit Encrypted Data Grid', desc: 'Disaster Management Act 2005 compliant' },
  ]

  return (
    <footer
      ref={containerRef}
      style={{
        marginTop: 36,
        padding: '16px 14px 20px',
        position: 'relative',
        zIndex: 50,
      }}
    >
      {/* ─── Compact Apple Hover Dock Capsule (Only ~52px tall in resting state!) ─── */}
      <div
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          background: 'rgba(255, 255, 255, 0.88)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(226, 232, 240, 0.9)',
          boxShadow: '0 10px 30px -6px rgba(0, 0, 0, 0.07), 0 1px 3px rgba(0,0,0,0.03)',
          borderRadius: 18,
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          position: 'relative',
        }}
      >
        {/* Left: Brand Identity + Live Telemetry Pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)',
              flexShrink: 0,
            }}
          >
            <Shield size={16} color="#FFFFFF" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A', lineHeight: 1.1, letterSpacing: -0.2 }}>
              SafeGround
            </span>
            <span style={{ fontSize: 9.5, fontWeight: 700, color: '#059669', display: 'flex', alignItems: 'center', gap: 4 }}>
              <span
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  background: '#10B981',
                  boxShadow: '0 0 6px #10B981',
                  display: 'inline-block',
                }}
              />
              <span>14ms • Bengaluru Grid</span>
            </span>
          </div>
        </div>

        {/* Center: Interactive Hover / Tap Popover Capsules */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          {/* 1. Hotlines Hover Capsule */}
          <div
            onMouseEnter={() => handleMouseEnter('hotlines')}
            onMouseLeave={handleMouseLeave}
            style={{ position: 'relative' }}
          >
            <button
              onClick={e => handleToggleClick('hotlines', e)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 11px',
                borderRadius: 10,
                background: activeMenu === 'hotlines' ? '#FEF2F2' : '#F8FAFC',
                border: activeMenu === 'hotlines' ? '1px solid #FECACA' : '1px solid #E2E8F0',
                color: activeMenu === 'hotlines' ? '#DC2626' : '#334155',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.18s ease',
              }}
            >
              <PhoneCall size={12} color="#EF4444" />
              <span>Hotlines</span>
              <span
                style={{
                  fontSize: 10,
                  padding: '1px 5px',
                  borderRadius: 10,
                  background: '#EF4444',
                  color: '#FFFFFF',
                  fontWeight: 800,
                }}
              >
                5
              </span>
              <ChevronDown
                size={11}
                style={{
                  transform: activeMenu === 'hotlines' ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.18s ease',
                  opacity: 0.6,
                }}
              />
            </button>

            {/* Hotlines Popover Drop-Up Card */}
            <AnimatePresence>
              {activeMenu === 'hotlines' && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  onMouseEnter={() => handleMouseEnter('hotlines')}
                  onMouseLeave={handleMouseLeave}
                  style={{
                    position: 'absolute',
                    bottom: 'calc(100% + 10px)',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 'clamp(280px, 86vw, 340px)',
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(24px)',
                    WebkitBackdropFilter: 'blur(24px)',
                    border: '1px solid rgba(226, 232, 240, 0.9)',
                    borderRadius: 16,
                    padding: '14px',
                    boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.03)',
                    zIndex: 100,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: '#DC2626', textTransform: 'uppercase', letterSpacing: 0.5, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <PhoneCall size={12} /> 24×7 Emergency Hotlines
                    </div>
                    <span style={{ fontSize: 10, color: '#64748B' }}>Tap to call</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {emergencyNumbers.map((h, i) => (
                      <a
                        key={i}
                        href={`tel:${h.num}`}
                        onClick={() => playClickSound()}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '7px 10px',
                          borderRadius: 8,
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          textDecoration: 'none',
                          color: '#0F172A',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 6,
                              background: '#FFFFFF',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              border: '1px solid #E2E8F0',
                            }}
                          >
                            <h.icon size={13} color={h.color} />
                          </div>
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700 }}>{h.label}</div>
                            <div style={{ fontSize: 10, color: '#64748B' }}>{h.desc}</div>
                          </div>
                        </div>

                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: 6,
                            background: '#0F172A',
                            color: '#FFFFFF',
                          }}
                        >
                          {h.num}
                        </span>
                      </a>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 2. Operations Hover Capsule */}
          <div
            onMouseEnter={() => handleMouseEnter('ops')}
            onMouseLeave={handleMouseLeave}
            style={{ position: 'relative' }}
          >
            <button
              onClick={e => handleToggleClick('ops', e)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 11px',
                borderRadius: 10,
                background: activeMenu === 'ops' ? '#ECFDF5' : '#F8FAFC',
                border: activeMenu === 'ops' ? '1px solid #A7F3D0' : '1px solid #E2E8F0',
                color: activeMenu === 'ops' ? '#059669' : '#334155',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.18s ease',
              }}
            >
              <Compass size={12} color="#059669" />
              <span>Operations</span>
              <span
                style={{
                  fontSize: 10,
                  padding: '1px 5px',
                  borderRadius: 10,
                  background: '#059669',
                  color: '#FFFFFF',
                  fontWeight: 800,
                }}
              >
                5
              </span>
              <ChevronDown
                size={11}
                style={{
                  transform: activeMenu === 'ops' ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.18s ease',
                  opacity: 0.6,
                }}
              />
            </button>

            {/* Operations Popover Drop-Up Card */}
            <AnimatePresence>
              {activeMenu === 'ops' && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  onMouseEnter={() => handleMouseEnter('ops')}
                  onMouseLeave={handleMouseLeave}
                  style={{
                    position: 'absolute',
                    bottom: 'calc(100% + 10px)',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 'clamp(280px, 86vw, 330px)',
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(24px)',
                    WebkitBackdropFilter: 'blur(24px)',
                    border: '1px solid rgba(226, 232, 240, 0.9)',
                    borderRadius: 16,
                    padding: '14px',
                    boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.03)',
                    zIndex: 100,
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#059669', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Compass size={12} /> Disaster Operations Grid
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {operationsLinks.map((item, i) => (
                      <Link
                        key={i}
                        to={item.to}
                        onClick={() => {
                          playClickSound()
                          setActiveMenu(null)
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 10px',
                          borderRadius: 8,
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          textDecoration: 'none',
                          color: '#0F172A',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <item.icon size={13} color="#059669" />
                          <span style={{ fontSize: 12, fontWeight: 700 }}>{item.title}</span>
                        </div>
                        <span style={{ fontSize: 10, color: '#059669', fontWeight: 700, background: '#ECFDF5', padding: '1px 6px', borderRadius: 5 }}>
                          {item.tag}
                        </span>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3. Safety Tools Hover Capsule */}
          <div
            onMouseEnter={() => handleMouseEnter('tools')}
            onMouseLeave={handleMouseLeave}
            style={{ position: 'relative' }}
          >
            <button
              onClick={e => handleToggleClick('tools', e)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 11px',
                borderRadius: 10,
                background: activeMenu === 'tools' ? '#F0FDF4' : '#F8FAFC',
                border: activeMenu === 'tools' ? '1px solid #BBF7D0' : '1px solid #E2E8F0',
                color: activeMenu === 'tools' ? '#15803D' : '#334155',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.18s ease',
              }}
            >
              <LifeBuoy size={12} color="#15803D" />
              <span>Safety Tools</span>
              <span
                style={{
                  fontSize: 10,
                  padding: '1px 5px',
                  borderRadius: 10,
                  background: '#15803D',
                  color: '#FFFFFF',
                  fontWeight: 800,
                }}
              >
                5
              </span>
              <ChevronDown
                size={11}
                style={{
                  transform: activeMenu === 'tools' ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.18s ease',
                  opacity: 0.6,
                }}
              />
            </button>

            {/* Safety Tools Popover Drop-Up Card */}
            <AnimatePresence>
              {activeMenu === 'tools' && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  onMouseEnter={() => handleMouseEnter('tools')}
                  onMouseLeave={handleMouseLeave}
                  style={{
                    position: 'absolute',
                    bottom: 'calc(100% + 10px)',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 'clamp(280px, 86vw, 340px)',
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(24px)',
                    WebkitBackdropFilter: 'blur(24px)',
                    border: '1px solid rgba(226, 232, 240, 0.9)',
                    borderRadius: 16,
                    padding: '14px',
                    boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.03)',
                    zIndex: 100,
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#15803D', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <LifeBuoy size={12} /> Resident Preparedness & Aid
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {safetyTools.map((tool, i) =>
                      tool.to ? (
                        <Link
                          key={i}
                          to={tool.to}
                          onClick={() => {
                            playClickSound()
                            setActiveMenu(null)
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 10px',
                            borderRadius: 8,
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            textDecoration: 'none',
                            color: '#0F172A',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <span style={{ fontSize: 12, fontWeight: 700 }}>{tool.title}</span>
                          <span style={{ fontSize: 9.5, color: '#15803D', fontWeight: 700, background: '#DCFCE7', padding: '1px 5px', borderRadius: 4 }}>
                            {tool.tag}
                          </span>
                        </Link>
                      ) : tool.action ? (
                        <div
                          key={i}
                          onClick={tool.action}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 10px',
                            borderRadius: 8,
                            background: '#ECFDF5',
                            border: '1px solid #A7F3D0',
                            color: '#065F46',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <span style={{ fontSize: 12, fontWeight: 800 }}>{tool.title}</span>
                          <span style={{ fontSize: 9.5, color: '#FFFFFF', fontWeight: 800, background: '#059669', padding: '1px 6px', borderRadius: 4 }}>
                            {tool.tag}
                          </span>
                        </div>
                      ) : (
                        <div
                          key={i}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 10px',
                            borderRadius: 8,
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            color: '#0F172A',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700 }}>{tool.title}</div>
                            <div style={{ fontSize: 10, color: '#64748B' }}>{tool.desc}</div>
                          </div>
                          <span style={{ fontSize: 9.5, color: '#475569', fontWeight: 700, background: '#E2E8F0', padding: '1px 5px', borderRadius: 4 }}>
                            {tool.tag}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 4. Affiliations Hover Capsule */}
          <div
            onMouseEnter={() => handleMouseEnter('affiliations')}
            onMouseLeave={handleMouseLeave}
            style={{ position: 'relative' }}
          >
            <button
              onClick={e => handleToggleClick('affiliations', e)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 11px',
                borderRadius: 10,
                background: activeMenu === 'affiliations' ? '#EFF6FF' : '#F8FAFC',
                border: activeMenu === 'affiliations' ? '1px solid #BFDBFE' : '1px solid #E2E8F0',
                color: activeMenu === 'affiliations' ? '#2563EB' : '#334155',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.18s ease',
              }}
            >
              <Building2 size={12} color="#2563EB" />
              <span>Affiliations</span>
              <span
                style={{
                  fontSize: 10,
                  padding: '1px 5px',
                  borderRadius: 10,
                  background: '#2563EB',
                  color: '#FFFFFF',
                  fontWeight: 800,
                }}
              >
                5
              </span>
              <ChevronDown
                size={11}
                style={{
                  transform: activeMenu === 'affiliations' ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.18s ease',
                  opacity: 0.6,
                }}
              />
            </button>

            {/* Affiliations Popover Drop-Up Card */}
            <AnimatePresence>
              {activeMenu === 'affiliations' && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  onMouseEnter={() => handleMouseEnter('affiliations')}
                  onMouseLeave={handleMouseLeave}
                  style={{
                    position: 'absolute',
                    bottom: 'calc(100% + 10px)',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 'clamp(280px, 86vw, 340px)',
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(24px)',
                    WebkitBackdropFilter: 'blur(24px)',
                    border: '1px solid rgba(226, 232, 240, 0.9)',
                    borderRadius: 16,
                    padding: '14px',
                    boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0,0,0,0.03)',
                    zIndex: 100,
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#2563EB', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Building2 size={12} /> Institutional Defense Grid
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {affiliations.map((item, i) => (
                      <div
                        key={i}
                        style={{
                          padding: '7px 10px',
                          borderRadius: 8,
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                        }}
                      >
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0F172A' }}>{item.name}</div>
                        <div style={{ fontSize: 10, color: '#64748B', marginTop: 1 }}>{item.desc}</div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Smooth Cross-Platform Back-to-Top Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={scrollToTop}
          title="Scroll smoothly back to top"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '6px 12px',
            borderRadius: 10,
            background: '#0F172A',
            border: 'none',
            color: '#FFFFFF',
            fontSize: 11.5,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.18)',
            flexShrink: 0,
          }}
        >
          <ChevronUp size={13} />
          <span>Top</span>
        </motion.button>
      </div>

      {/* ─── Ultra-Minimal Bottom Micro-Bar (Single Concise Line) ─── */}
      <div
        style={{
          maxWidth: 1180,
          margin: '8px auto 0',
          textAlign: 'center',
          fontSize: 10.5,
          color: '#94A3B8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: 6,
        }}
      >
        <span>© 2026 SafeGround Bengaluru</span>
        <span>•</span>
        <span>Disaster Management Act 2005</span>
        <span>•</span>
        <span>Privacy & Terms</span>
        <span>•</span>
        <span>Open Government Data (OGDL India)</span>
      </div>
    </footer>
  )
}
