import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AlertTriangle,
  Radio,
  CheckCircle2,
  Share2,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Info,
  X,
  Sparkles,
  MapPin,
  Clock,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react'
import { playClickSound, playSuccessSound, playAlertSound } from '../utils/audioFeedback'

export interface AdvisoryItem {
  id: string
  title: string
  sev: string
  zone: string
  time: string
  detail: string
  action: string
  isOfficialGovt?: boolean
}

interface AppleCitizenAdvisoryProps {
  alerts: AdvisoryItem[]
  isAuthority?: boolean
  onAcknowledge: (id: string, e: React.MouseEvent) => void
  onShare: (title: string, e: React.MouseEvent) => void
  acknowledgedCount?: number
}

const SEVERITY_CONFIG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  CRITICAL: { color: '#DC2626', bg: '#FEF2F2', border: '#FECACA', label: 'CRITICAL' },
  HIGH: { color: '#DC2626', bg: '#FEF2F2', border: '#FECACA', label: 'SEVERE' },
  MODERATE: { color: '#D97706', bg: '#FFFBEB', border: '#FDE68A', label: 'WATCH' },
  LOW: { color: '#059669', bg: '#ECFDF5', border: '#A7F3D0', label: 'INFO' },
}

export default function AppleCitizenAdvisory({
  alerts,
  isAuthority = false,
  onAcknowledge,
  onShare,
  acknowledgedCount = 0,
}: AppleCitizenAdvisoryProps) {
  const [filterSev, setFilterSev] = useState<'ALL' | 'HIGH' | 'MODERATE' | 'LOW'>('ALL')
  const [activeCardIndex, setActiveCardIndex] = useState(0)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const [modalAlert, setModalAlert] = useState<AdvisoryItem | null>(null)

  const trackRef = useRef<HTMLDivElement>(null)

  const filteredAlerts = alerts.filter((a) => {
    if (filterSev === 'ALL') return true
    if (filterSev === 'HIGH') return a.sev === 'HIGH' || a.sev === 'CRITICAL'
    return a.sev === filterSev
  })

  // Safe boundary check on filtered change
  useEffect(() => {
    if (activeCardIndex >= filteredAlerts.length) {
      setActiveCardIndex(Math.max(0, filteredAlerts.length - 1))
    }
  }, [filteredAlerts.length])

  // Stop speech when component unmounts or active alert changes
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  // Speech synthesis Siri-style voice readout
  const handleSpeak = (alert: AdvisoryItem, e?: React.MouseEvent) => {
    e?.stopPropagation()
    playClickSound()

    if (!('speechSynthesis' in window)) {
      return
    }

    if (isSpeaking && speakingId === alert.id) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      setSpeakingId(null)
      return
    }

    window.speechSynthesis.cancel()

    const speechText = `Emergency Advisory for ${alert.zone}. ${alert.title}. Recommended citizen action: ${alert.action}`
    const utterance = new SpeechSynthesisUtterance(speechText)
    utterance.rate = 1.02
    utterance.pitch = 1.0
    utterance.onend = () => {
      setIsSpeaking(false)
      setSpeakingId(null)
    }
    utterance.onerror = () => {
      setIsSpeaking(false)
      setSpeakingId(null)
    }

    setIsSpeaking(true)
    setSpeakingId(alert.id)
    window.speechSynthesis.speak(utterance)
  }

  // Carousel scroll helpers
  const handleTrackScroll = () => {
    if (!trackRef.current) return
    const el = trackRef.current
    const card = el.firstElementChild as HTMLElement | null
    const cardWidth = card ? card.offsetWidth + 12 : 320
    const index = Math.round(el.scrollLeft / cardWidth)
    setActiveCardIndex(Math.max(0, Math.min(index, filteredAlerts.length - 1)))
  }

  const scrollToCard = (index: number) => {
    if (!trackRef.current) return
    const el = trackRef.current
    const card = el.firstElementChild as HTMLElement | null
    const cardWidth = card ? card.offsetWidth + 12 : 320
    el.scrollTo({ left: index * cardWidth, behavior: 'smooth' })
    setActiveCardIndex(index)
  }

  const scrollPrev = () => {
    scrollToCard(Math.max(0, activeCardIndex - 1))
  }

  const scrollNext = () => {
    scrollToCard(Math.min(filteredAlerts.length - 1, activeCardIndex + 1))
  }

  const currentAlert = filteredAlerts[activeCardIndex] || filteredAlerts[0]

  return (
    <div
      className="apple-advisory-container"
      style={{
        background: '#FFFFFF',
        borderRadius: 20,
        border: '0.5px solid rgba(60, 60, 67, 0.14)',
        boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.04)',
        padding: '16px 18px',
        overflow: 'hidden',
        position: 'relative',
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
      }}
    >
      {/* ─── 1. Apple Live Activity Ticker Capsule ──────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(242, 242, 247, 0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '0.5px solid rgba(60, 60, 67, 0.12)',
          borderRadius: 14,
          padding: '8px 12px',
          marginBottom: 14,
          gap: 10,
        }}
      >
        {/* Left: Animated Live Radar Dot */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: '#FF3B30',
              boxShadow: '0 0 8px rgba(255, 59, 48, 0.6)',
              display: 'inline-block',
            }}
          />
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: 0.4,
              color: '#1C1C1E',
            }}
          >
            {isAuthority ? 'TACTICAL GRID' : 'LIVE DIRECTIVE'}
          </span>
        </div>

        {/* Center: Glancable Ticker Snippet */}
        {currentAlert ? (
          <div
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: 12,
              fontWeight: 600,
              color: '#3A3A3C',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              padding: '0 4px',
            }}
            title={currentAlert.title}
          >
            <span style={{ color: '#059669', fontWeight: 700 }}>
              Action:
            </span>{' '}
            {currentAlert.action}
          </div>
        ) : (
          <div style={{ flex: 1, fontSize: 11.5, color: '#8E8E93' }}>
            All Bengaluru zones clear • KSNDMC monitoring
          </div>
        )}

        {/* Right: Siri Voice Readout & Total Count */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {currentAlert && (
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={(e) => handleSpeak(currentAlert, e)}
              title={isSpeaking ? 'Stop voice broadcast' : 'Play voice broadcast'}
              aria-label="Voice audio broadcast"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 8px',
                borderRadius: 12,
                background: isSpeaking ? '#FF3B30' : '#FFFFFF',
                color: isSpeaking ? '#FFFFFF' : '#007AFF',
                border: '0.5px solid rgba(60, 60, 67, 0.15)',
                fontSize: 10.5,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              }}
            >
              {isSpeaking ? (
                <>
                  <VolumeX size={12} />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 size={12} />
                  <span>Voice</span>
                </>
              )}
            </motion.button>
          )}

          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: '#8E8E93',
              background: '#FFFFFF',
              border: '0.5px solid rgba(60, 60, 67, 0.12)',
              padding: '2px 6px',
              borderRadius: 6,
            }}
          >
            {filteredAlerts.length}
          </span>
        </div>
      </div>

      {/* ─── 2. Header Title & Segmented Category Pills ────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div>
          <h3
            style={{
              margin: 0,
              fontSize: 'clamp(15px, 3.2vw, 17px)',
              fontWeight: 700,
              color: '#1C1C1E',
              letterSpacing: -0.2,
            }}
          >
            {!isAuthority ? 'Resident Weather & Street Advisories' : 'Command Operations & Drainage Dispatch'}
          </h3>
          <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#8E8E93' }}>
            Concise, verified guidance from KSNDMC & BBMP Control Cell.
          </p>
        </div>

        {/* Apple Segmented Filter Tabs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: 'rgba(120, 120, 128, 0.08)',
            padding: 2,
            borderRadius: 9,
            gap: 2,
          }}
        >
          {(['ALL', 'HIGH', 'MODERATE', 'LOW'] as const).map((sev) => {
            const count =
              sev === 'ALL'
                ? alerts.length
                : sev === 'HIGH'
                ? alerts.filter((a) => a.sev === 'HIGH' || a.sev === 'CRITICAL').length
                : alerts.filter((a) => a.sev === sev).length

            const isActive = filterSev === sev
            const label = sev === 'ALL' ? 'All' : sev === 'HIGH' ? 'Severe' : sev === 'MODERATE' ? 'Watch' : 'Info'

            return (
              <button
                key={sev}
                onClick={() => {
                  playClickSound()
                  setFilterSev(sev)
                }}
                style={{
                  border: 'none',
                  borderRadius: 7,
                  padding: '3px 7px',
                  background: isActive ? '#FFFFFF' : 'transparent',
                  color: isActive ? '#1C1C1E' : '#8E8E93',
                  fontSize: 10.5,
                  fontWeight: isActive ? 700 : 500,
                  cursor: 'pointer',
                  boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                {label} ({count})
              </button>
            )
          })}
        </div>
      </div>

      {/* ─── 3. Apple Weather-Style Horizontal Swipe Cards Track ───── */}
      {filteredAlerts.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '28px 16px',
            background: '#F9FAFB',
            borderRadius: 14,
            border: '0.5px dashed #D1D5DB',
            color: '#6B7280',
          }}
        >
          <CheckCircle2 size={24} color="#059669" style={{ margin: '0 auto 6px', display: 'block' }} />
          <div style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>
            All Advisories Acknowledged
          </div>
          <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>
            {acknowledgedCount} cleared notice(s). New alerts stream here automatically.
          </div>
        </div>
      ) : (
        <div>
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            className="citizen-tracker-carousel"
            style={{
              display: 'flex',
              gap: 12,
              overflowX: 'auto',
              scrollSnapType: 'x mandatory',
              WebkitOverflowScrolling: 'touch',
              padding: '2px 2px 8px 2px',
              scrollbarWidth: 'none',
            }}
          >
            {filteredAlerts.map((alert, idx) => {
              const meta = SEVERITY_CONFIG[alert.sev] || SEVERITY_CONFIG.LOW
              const isCurrentlySpeaking = isSpeaking && speakingId === alert.id

              return (
                <div
                  key={alert.id}
                  style={{
                    flex: '0 0 clamp(280px, 82vw, 360px)',
                    scrollSnapAlign: 'start',
                    background: '#FFFFFF',
                    border: `1px solid ${isCurrentlySpeaking ? '#007AFF' : meta.border}`,
                    borderRadius: 14,
                    padding: '12px 14px',
                    boxShadow: isCurrentlySpeaking
                      ? '0 4px 16px rgba(0, 122, 255, 0.15)'
                      : '0 2px 8px rgba(0, 0, 0, 0.03)',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: 128,
                    position: 'relative',
                    transition: 'border 0.2s ease, box-shadow 0.2s ease',
                  }}
                >
                  {/* Card Top: Severity Badge + Zone + Time */}
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        marginBottom: 6,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                        <span
                          style={{
                            fontSize: 9.5,
                            fontWeight: 800,
                            padding: '2px 6px',
                            borderRadius: 5,
                            color: meta.color,
                            background: meta.bg,
                            border: `0.5px solid ${meta.border}`,
                            flexShrink: 0,
                          }}
                        >
                          {meta.label}
                        </span>

                        {alert.isOfficialGovt && (
                          <span
                            style={{
                              fontSize: 9,
                              fontWeight: 800,
                              padding: '1px 5px',
                              borderRadius: 4,
                              background: '#EF4444',
                              color: '#FFFFFF',
                              flexShrink: 0,
                            }}
                          >
                            GOVT DIRECTIVE
                          </span>
                        )}

                        <span
                          style={{
                            fontSize: 10.5,
                            color: '#6B7280',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          📍 {alert.zone.split('(')[0]}
                        </span>
                      </div>

                      <span style={{ fontSize: 10.5, color: '#9CA3AF', flexShrink: 0 }}>
                        {alert.time}
                      </span>
                    </div>

                    {/* Headline Title */}
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: '#111827',
                        lineHeight: 1.3,
                        marginBottom: 8,
                      }}
                    >
                      {alert.title}
                    </div>

                    {/* Citizen Action Pill (Apple Highlight Style) */}
                    <div
                      style={{
                        background: '#F0FDF4',
                        border: '0.5px solid #A7F3D0',
                        borderRadius: 8,
                        padding: '6px 9px',
                        fontSize: 11,
                        color: '#065F46',
                        fontWeight: 600,
                        lineHeight: 1.3,
                        marginBottom: 8,
                      }}
                    >
                      ⚡ <b style={{ color: '#047857' }}>Citizen Action:</b> {alert.action}
                    </div>
                  </div>

                  {/* Card Bottom Controls */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 6,
                      borderTop: '0.5px solid #F3F4F6',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      {/* Siri Voice Button */}
                      <button
                        onClick={(e) => handleSpeak(alert, e)}
                        title="Voice Readout"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          padding: '3px 7px',
                          borderRadius: 6,
                          background: isCurrentlySpeaking ? '#007AFF' : '#F3F4F6',
                          color: isCurrentlySpeaking ? '#FFFFFF' : '#374151',
                          border: 'none',
                          fontSize: 10.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Volume2 size={11} />
                        <span>{isCurrentlySpeaking ? 'Playing' : 'Listen'}</span>
                      </button>

                      {/* Share Button */}
                      <button
                        onClick={(e) => onShare(alert.title, e)}
                        title="Share Advisory"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          padding: '3px 7px',
                          borderRadius: 6,
                          background: '#F3F4F6',
                          color: '#374151',
                          border: 'none',
                          fontSize: 10.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Share2 size={11} />
                        <span>Share</span>
                      </button>

                      {/* Full Briefing Modal Opener */}
                      <button
                        onClick={() => {
                          playClickSound()
                          setModalAlert(alert)
                        }}
                        title="Open Full Civil Engineering Details"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          padding: '3px 7px',
                          borderRadius: 6,
                          background: '#F3F4F6',
                          color: '#374151',
                          border: 'none',
                          fontSize: 10.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Info size={11} />
                        <span>Details</span>
                      </button>
                    </div>

                    {/* Acknowledge Button */}
                    <button
                      onClick={(e) => onAcknowledge(alert.id, e)}
                      title="Clear Advisory"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: '#ECFDF5',
                        color: '#059669',
                        border: '0.5px solid #A7F3D0',
                        fontSize: 10.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <CheckCircle2 size={11} />
                      <span>Clear</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* ─── 4. Carousel Pagination & Navigation ──────────────────── */}
          {filteredAlerts.length > 1 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 8,
                paddingTop: 8,
                borderTop: '0.5px solid #F3F4F6',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#8E8E93' }}>
                <span style={{ color: '#059669', fontWeight: 600 }}>⇄ Swipe</span>
                <span>or use arrows</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={scrollPrev}
                  disabled={activeCardIndex === 0}
                  aria-label="Previous advisory"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    background: activeCardIndex === 0 ? '#F9FAFB' : '#FFFFFF',
                    border: '0.5px solid #D1D5DB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: activeCardIndex === 0 ? 'not-allowed' : 'pointer',
                    color: activeCardIndex === 0 ? '#9CA3AF' : '#111827',
                    padding: 0,
                  }}
                >
                  <ChevronLeft size={14} />
                </motion.button>

                {/* Dot Indicators */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {filteredAlerts.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => scrollToCard(i)}
                      aria-label={`Go to advisory ${i + 1}`}
                      style={{
                        width: i === activeCardIndex ? 14 : 5,
                        height: 5,
                        borderRadius: 3,
                        background: i === activeCardIndex ? '#059669' : '#D1D5DB',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                    />
                  ))}
                </div>

                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={scrollNext}
                  disabled={activeCardIndex >= filteredAlerts.length - 1}
                  aria-label="Next advisory"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    background: activeCardIndex >= filteredAlerts.length - 1 ? '#F9FAFB' : '#FFFFFF',
                    border: '0.5px solid #D1D5DB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: activeCardIndex >= filteredAlerts.length - 1 ? 'not-allowed' : 'pointer',
                    color: activeCardIndex >= filteredAlerts.length - 1 ? '#9CA3AF' : '#111827',
                    padding: 0,
                  }}
                >
                  <ChevronRight size={14} />
                </motion.button>

                <span style={{ fontSize: 10.5, fontWeight: 600, color: '#6B7280', marginLeft: 4 }}>
                  {activeCardIndex + 1} of {filteredAlerts.length}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── 5. Apple Full Civil Engineering Briefing Sheet Modal ──── */}
      <AnimatePresence>
        {modalAlert && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10000,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              background: 'rgba(0, 0, 0, 0.45)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              padding: '16px',
            }}
            onClick={() => setModalAlert(null)}
          >
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: 520,
                background: '#FFFFFF',
                borderRadius: 22,
                padding: '22px 24px',
                boxShadow: '0 25px 60px rgba(0, 0, 0, 0.25)',
                boxSizing: 'border-box',
                border: '0.5px solid rgba(60, 60, 67, 0.14)',
              }}
            >
              {/* Sheet Drag Handle */}
              <div
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 2,
                  background: 'rgba(60, 60, 67, 0.3)',
                  margin: '0 auto 16px',
                }}
              />

              {/* Sheet Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}
              >
                <div>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '2px 7px',
                      borderRadius: 5,
                      background: '#FEF2F2',
                      color: '#DC2626',
                      border: '0.5px solid #FECACA',
                      display: 'inline-block',
                      marginBottom: 6,
                    }}
                  >
                    CIVIL EMERGENCY BRIEFING • {modalAlert.sev}
                  </span>
                  <h4 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#111827' }}>
                    {modalAlert.title}
                  </h4>
                </div>

                <button
                  onClick={() => setModalAlert(null)}
                  style={{
                    background: '#F3F4F6',
                    border: 'none',
                    borderRadius: '50%',
                    width: 28,
                    height: 28,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#4B5563',
                    cursor: 'pointer',
                  }}
                >
                  <X size={15} />
                </button>
              </div>

              {/* Technical Scope */}
              <div
                style={{
                  background: '#F9FAFB',
                  border: '0.5px solid #E5E7EB',
                  borderRadius: 12,
                  padding: '12px 14px',
                  fontSize: 12,
                  color: '#374151',
                  lineHeight: 1.5,
                  marginBottom: 12,
                }}
              >
                <div style={{ fontWeight: 700, color: '#111827', marginBottom: 4 }}>
                  Municipal Engineering Assessment:
                </div>
                <div>{modalAlert.detail}</div>
                <div style={{ marginTop: 8, fontSize: 11, color: '#6B7280' }}>
                  Zone: <b>{modalAlert.zone}</b> • Timestamp: <b>{modalAlert.time}</b>
                </div>
              </div>

              {/* Action Directive */}
              <div
                style={{
                  background: '#ECFDF5',
                  border: '0.5px solid #A7F3D0',
                  borderRadius: 12,
                  padding: '12px 14px',
                  fontSize: 12.5,
                  color: '#065F46',
                  fontWeight: 600,
                  marginBottom: 16,
                }}
              >
                ⚡ <b>Mandatory Citizen Action:</b> {modalAlert.action}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button
                  onClick={(e) => handleSpeak(modalAlert, e)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '8px 14px',
                    borderRadius: 10,
                    background: '#F3F4F6',
                    color: '#111827',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Volume2 size={13} />
                  <span>Siri Voice</span>
                </button>

                <button
                  onClick={(e) => onShare(modalAlert.title, e)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '8px 14px',
                    borderRadius: 10,
                    background: '#F3F4F6',
                    color: '#111827',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Share2 size={13} />
                  <span>Share</span>
                </button>

                <button
                  onClick={(e) => {
                    onAcknowledge(modalAlert.id, e)
                    setModalAlert(null)
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '8px 16px',
                    borderRadius: 10,
                    background: '#059669',
                    color: '#FFFFFF',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(5, 150, 105, 0.3)',
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>Acknowledge Notice</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
