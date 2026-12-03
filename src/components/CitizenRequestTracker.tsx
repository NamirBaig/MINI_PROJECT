import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Clock, CheckCircle2, XCircle, Truck, HeartPulse, Bed,
  Droplets, ShieldAlert, AlertTriangle, Phone, MapPin, Building2,
  ChevronRight, ChevronLeft, RefreshCw, PlusCircle, Mail, ExternalLink, Printer,
  Copy, Sparkles, Navigation, User, ArrowRight, ShieldCheck, Check
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../context/ToastContext'
import {
  getAllRequests,
  subscribeToRequests,
  type EmergencyRequest
} from '../services/requestService'
import { sendEmergencyDispatchEmail } from '../services/emailService'
import { playClickSound, playSuccessSound, playAlertSound } from '../utils/audioFeedback'
import EmergencyRequestModal from './EmergencyRequestModal'

interface CitizenRequestTrackerProps {
  onRequestClick?: () => void
}

export default function CitizenRequestTracker({ onRequestClick }: CitizenRequestTrackerProps = {}) {
  const { user } = useAuth()
  const toast = useToast()

  const [requests, setRequests] = useState<EmergencyRequest[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  
  // Official Dispatch Email Memo Modal
  const [emailMemoRequest, setEmailMemoRequest] = useState<EmergencyRequest | null>(null)
  const [emailSending, setEmailSending] = useState<boolean>(false)

  // Carousel scroll navigation ref & state
  const trackRef = useRef<HTMLDivElement>(null)
  const [activeCardIndex, setActiveCardIndex] = useState(0)

  const refresh = () => {
    const all = getAllRequests()
    setRequests(all)
  }

  useEffect(() => {
    refresh()
    const unsubscribeReq = subscribeToRequests(refresh)
    return () => {
      unsubscribeReq()
    }
  }, [user])

  const handleOpenModal = () => {
    playClickSound()
    if (onRequestClick) {
      onRequestClick()
    } else {
      setModalOpen(true)
    }
  }

  const activeEmailDisplay = user?.email || 'Registered Citizen'
  const pendingCount = requests.filter(r => r.status === 'PENDING').length
  const arrivingCount = requests.filter(r => r.status === 'APPROVED' || r.status === 'DISPATCHED').length
  const displayedRequests = requests

  // Carousel scroll helpers
  const handleTrackScroll = () => {
    if (!trackRef.current) return
    const el = trackRef.current
    const card = el.firstElementChild as HTMLElement | null
    const cardWidth = card ? card.offsetWidth + 12 : 320
    const index = Math.round(el.scrollLeft / cardWidth)
    setActiveCardIndex(Math.max(0, Math.min(index, displayedRequests.length - 1)))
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
    scrollToCard(Math.min(displayedRequests.length - 1, activeCardIndex + 1))
  }

  return (
    <div className="bento-card" style={{ position: 'relative', overflow: 'hidden', padding: '16px 18px' }}>
      {/* ─── Top Header & Email Selector ──────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              borderRadius: 14,
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#059669',
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: 0.2,
            }}>
              <HeartPulse size={12} color="#059669" />
              EMERGENCY RESOURCE TRACKER
            </span>
          </div>

          <h2 style={{ margin: 0, fontSize: 'clamp(16px, 3.5vw, 19px)', fontWeight: 700, color: 'var(--tx)', letterSpacing: -0.3 }}>
            Hospital Bed Allocation & Live Transport Dispatch
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--tx-muted)', fontWeight: 400 }}>
            Real-time ambulance ETA, allocated hospital ICU bed bays, and official dispatch notices.
          </p>
        </div>

        {/* Action Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenModal}
            className="btn-shiny"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 12px',
              fontSize: 11.5,
              fontWeight: 700,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
              color: '#FFFFFF',
              border: 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <PlusCircle size={13} />
            <span>Request Beds / Supplies</span>
          </motion.button>
        </div>
      </div>

      {/* ─── Summary Sub-bar ─── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid #E2E8F0',
        paddingBottom: 8,
        marginBottom: 12,
        flexWrap: 'wrap',
        gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            fontSize: 11,
            fontWeight: 700,
            padding: '3px 8px',
            borderRadius: 6,
            background: '#F1F5F9',
            color: '#475569',
          }}>
            {displayedRequests.length} Total {displayedRequests.length === 1 ? 'Dispatch' : 'Dispatches'}
          </span>
          <span style={{ fontSize: 11, color: 'var(--tx-muted)' }}>
            All requests unified in real-time
          </span>
        </div>
      </div>


      {/* ─── Requests List Rendering (Swipe Carousel or List) ────── */}
      {displayedRequests.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '28px 16px',
          background: '#F8FAFC',
          border: '1px dashed #CBD5E1',
          borderRadius: 12,
        }}>
          <Bed size={28} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
          <h3 style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 700, color: 'var(--tx)' }}>
            No Requests Found for {activeEmailDisplay}
          </h3>
          <p style={{ margin: '0 auto 14px', maxWidth: 420, fontSize: 12, color: 'var(--tx-muted)' }}>
            Need critical care ICU beds, general ward admission, or clean water tankers? Submit an immediate distress request to Incident Command.
          </p>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenModal}
            style={{
              padding: '7px 14px',
              borderRadius: 7,
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#059669',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            + Submit New Emergency Request
          </motion.button>
        </div>
      ) : (
        <div>
          {/* Main Container: Space-Saving Horizontal Carousel track */}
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
              paddingBottom: 8,
              paddingTop: 2,
              scrollbarWidth: 'none',
            }}
          >
            {displayedRequests.map(req => {
              const isApproved = req.status === 'APPROVED' || req.status === 'DISPATCHED'
              const isDispatched = req.status === 'DISPATCHED'
              const isDenied = req.status === 'DENIED'
              const isPending = req.status === 'PENDING'
              const isExpanded = expandedId === req.id

              return (
                <div
                  key={req.id}
                  style={{
                    flex: '0 0 clamp(285px, 84vw, 360px)',
                    scrollSnapAlign: 'start',
                    background: isApproved
                      ? '#FFFFFF'
                      : isDenied
                      ? '#FFFFFF'
                      : '#FFFFFF',
                    border: isApproved
                      ? '1px solid #A7F3D0'
                      : isDenied
                      ? '1px solid #FECACA'
                      : '1px solid #FDE68A',
                    borderRadius: 14,
                    padding: '13px 15px',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
                    position: 'relative',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  {/* Top Status Header */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <div style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: isApproved ? '#ECFDF5' : isDenied ? '#FEE2E2' : '#FEF3C7',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          border: isApproved ? '0.5px solid #A7F3D0' : isDenied ? '0.5px solid #FECACA' : '0.5px solid #FDE68A',
                        }}>
                          {isApproved ? <Truck size={17} color="#059669" /> : isDenied ? <XCircle size={17} color="#DC2626" /> : <Clock size={17} color="#D97706" />}
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'nowrap' }}>
                            <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--tx)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {req.quantity}x {req.resourceType}
                            </span>
                            <span style={{
                              fontSize: 9.5,
                              fontWeight: 700,
                              padding: '1px 5px',
                              borderRadius: 4,
                              background: req.urgency === 'CRITICAL' ? '#FEE2E2' : req.urgency === 'HIGH' ? '#FEF3C7' : '#ECFDF5',
                              color: req.urgency === 'CRITICAL' ? '#DC2626' : req.urgency === 'HIGH' ? '#D97706' : '#059669',
                              border: req.urgency === 'CRITICAL' ? '0.5px solid #FECACA' : 'none',
                              flexShrink: 0,
                            }}>
                              {req.urgency}
                            </span>
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--tx-muted)', marginTop: 1 }}>
                            Token: <span style={{ color: 'var(--tx)', fontWeight: 600 }}>#{req.id.slice(0, 8)}</span> • {req.zone}
                          </div>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '3px 8px',
                        borderRadius: 14,
                        background: isApproved ? '#ECFDF5' : isDenied ? '#FEF2F2' : '#FFFBEB',
                        border: isApproved ? '1px solid #10B981' : isDenied ? '1px solid #EF4444' : '1px solid #F59E0B',
                        color: isApproved ? '#059669' : isDenied ? '#DC2626' : '#D97706',
                        fontSize: 10.5,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}>
                        {isApproved && <span className="live-dot" style={{ background: '#10B981', width: 5, height: 5 }} />}
                        {isDispatched ? 'En Route' : isApproved ? 'Accepted' : isDenied ? 'Redirected' : 'Triage Queue'}
                      </span>
                    </div>

                    {/* Compact Dispatch Content: Approved */}
                    {isApproved && (
                      <div style={{
                        background: '#F8FAFC',
                        border: '0.5px solid #E2E8F0',
                        borderRadius: 9,
                        padding: '9px 11px',
                        marginBottom: 10,
                      }}>
                        {/* 3-Step Slim Progress Track */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span style={{ fontSize: 10, fontWeight: 700, color: '#059669', display: 'flex', alignItems: 'center', gap: 3 }}>
                            ✓ Logged
                          </span>
                          <span style={{ flex: 1, height: 1.5, background: '#10B981', margin: '0 6px' }} />
                          <span style={{ fontSize: 10, fontWeight: 700, color: '#059669', display: 'flex', alignItems: 'center', gap: 3 }}>
                            ✓ Bed Allocated
                          </span>
                          <span style={{ flex: 1, height: 1.5, background: isDispatched ? '#10B981' : '#CBD5E1', margin: '0 6px' }} />
                          <span style={{ fontSize: 10, fontWeight: 700, color: isDispatched ? '#059669' : 'var(--tx-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
                            {isDispatched ? '🚚 In Transit' : '⏱️ Standby'}
                          </span>
                        </div>

                        {/* Facility & Transport Summary */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <Building2 size={13} color="#059669" style={{ flexShrink: 0 }} />
                            <span style={{ fontWeight: 600, color: 'var(--tx)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {req.allocatedHospital || 'Victoria Hospital Emergency'}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#059669', fontWeight: 600 }}>
                            <span>🛏️ {req.hospitalBedNumber || 'ICU Bay #04'}</span>
                            <span>•</span>
                            <span>ETA: {req.dispatchEta || '12-15m'}</span>
                          </div>

                          {req.dispatchVehicle && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10.5, color: 'var(--tx-muted)' }}>
                              <Truck size={12} color="#0284C7" style={{ flexShrink: 0 }} />
                              <span>{req.dispatchVehicle}</span>
                              {req.driverPhone && (
                                <>
                                  <span>•</span>
                                  <Phone size={11} color="#D97706" style={{ flexShrink: 0 }} />
                                  <span style={{ color: '#D97706', fontWeight: 600 }}>{req.driverPhone}</span>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Compact Content: Denied */}
                    {isDenied && (
                      <div style={{
                        background: '#FFF5F5',
                        border: '0.5px solid #FED7D7',
                        borderRadius: 9,
                        padding: '9px 11px',
                        marginBottom: 10,
                        fontSize: 11,
                        color: '#742A2A',
                      }}>
                        <div style={{ fontWeight: 700, color: '#DC2626', marginBottom: 2 }}>
                          📍 Redirected to Municipal Shelter:
                        </div>
                        <div style={{ fontWeight: 600, color: '#1A202C' }}>
                          {req.redirectShelter || 'Kanteerava Indoor Stadium Relief Camp'}
                        </div>
                        {req.actionNotes && (
                          <div style={{ fontSize: 10.5, color: '#718096', marginTop: 3 }}>
                            Reason: {req.actionNotes}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Compact Content: Pending */}
                    {isPending && (
                      <div style={{
                        background: '#FFFDF5',
                        border: '0.5px solid #FEEBC8',
                        borderRadius: 9,
                        padding: '9px 11px',
                        marginBottom: 10,
                        fontSize: 11,
                        color: '#744210',
                      }}>
                        <div style={{ fontWeight: 700, color: '#D97706' }}>
                          ⏳ Assessing Capacity in {req.zone} Zone
                        </div>
                        <div style={{ fontSize: 10.5, color: '#718096', marginTop: 2 }}>
                          BBMP disaster medical coordinators are reviewing bed availability and routing your 108 vehicle.
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 8,
                      borderTop: '0.5px solid #E2E8F0',
                      gap: 6,
                    }}>
                      <button
                        onClick={() => setEmailMemoRequest(req)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 8px',
                          borderRadius: 6,
                          background: '#F1F5F9',
                          border: '0.5px solid #CBD5E1',
                          color: '#334155',
                          fontSize: 10.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Mail size={12} color="#059669" />
                        <span>Official Notice</span>
                      </button>

                      <button
                        onClick={() => setExpandedId(isExpanded ? null : req.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#059669',
                          fontSize: 10.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: '4px 6px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                        }}
                      >
                        <span>{isExpanded ? 'Hide' : 'Audit Trail'}</span>
                        <ChevronRight size={12} style={{ transform: isExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s' }} />
                      </button>
                    </div>

                    {/* Expandable Audit Trail */}
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        style={{
                          marginTop: 8,
                          paddingTop: 8,
                          borderTop: '1px dashed #E2E8F0',
                          fontSize: 10.5,
                          color: '#475569',
                        }}
                      >
                        <div style={{ marginBottom: 6 }}>
                          <b>Pickup:</b> {req.address} ({req.zone})
                        </div>
                        {req.patientNotes && (
                          <div style={{ marginBottom: 6 }}>
                            <b>Condition:</b> {req.patientNotes}
                          </div>
                        )}
                        <div style={{ fontSize: 10, color: 'var(--tx-muted)' }}>
                          Created: {new Date(req.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Carousel Navigation Controller & Indicators */}
          {displayedRequests.length > 1 && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 10,
              paddingTop: 8,
              borderTop: '0.5px solid #F1F5F9',
              flexWrap: 'wrap',
              gap: 8,
            }}>
              {/* Swipe Left/Right Hint */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--tx-muted)' }}>
                <span style={{ color: '#059669', fontWeight: 600 }}>⇄ Swipe horizontally</span>
                <span>to view all {displayedRequests.length} requests</span>
              </div>

              {/* Arrow Buttons & Page Dots */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={scrollPrev}
                  disabled={activeCardIndex === 0}
                  aria-label="Scroll to previous request"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    background: activeCardIndex === 0 ? '#F1F5F9' : '#FFFFFF',
                    border: '0.5px solid #CBD5E1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: activeCardIndex === 0 ? 'not-allowed' : 'pointer',
                    color: activeCardIndex === 0 ? '#94A3B8' : '#0F172A',
                    padding: 0,
                  }}
                >
                  <ChevronLeft size={14} />
                </motion.button>

                {/* Dot Indicators */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {displayedRequests.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => scrollToCard(i)}
                      aria-label={`Go to request ${i + 1}`}
                      style={{
                        width: i === activeCardIndex ? 16 : 6,
                        height: 6,
                        borderRadius: 3,
                        background: i === activeCardIndex ? '#059669' : '#CBD5E1',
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
                  disabled={activeCardIndex >= displayedRequests.length - 1}
                  aria-label="Scroll to next request"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    background: activeCardIndex >= displayedRequests.length - 1 ? '#F1F5F9' : '#FFFFFF',
                    border: '0.5px solid #CBD5E1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: activeCardIndex >= displayedRequests.length - 1 ? 'not-allowed' : 'pointer',
                    color: activeCardIndex >= displayedRequests.length - 1 ? '#94A3B8' : '#0F172A',
                    padding: 0,
                  }}
                >
                  <ChevronRight size={14} />
                </motion.button>

                <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--tx-muted)', marginLeft: 4 }}>
                  {activeCardIndex + 1} of {displayedRequests.length}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── Modal 1: Official Email Dispatch Memorandum (Portaled outside bento-card transform) ────────── */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {emailMemoRequest && (
            <div
              onClick={() => setEmailMemoRequest(null)}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 10050,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
                background: 'rgba(2, 6, 4, 0.85)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              <motion.div
                onClick={(e) => e.stopPropagation()}
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                style={{
                  width: '100%',
                  maxWidth: 620,
                  maxHeight: '88vh',
                  overflowY: 'auto',
                  background: '#0B1612',
                  border: '1px solid #10B981',
                  borderRadius: 18,
                  padding: '22px 24px',
                  color: '#FFFFFF',
                  boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 40px rgba(16, 185, 129, 0.25)',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                }}
              >
                {/* Email Client Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, borderBottom: '1px solid rgba(255, 255, 255, 0.12)', paddingBottom: 12, marginBottom: 14 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, color: '#34D399', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                      <Mail size={13} /> OFFICIAL DISPATCH NOTIFICATION
                    </div>
                    <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#FFFFFF' }}>
                      Government of Karnataka Emergency Command
                    </h3>
                  </div>

                  <button
                    onClick={() => setEmailMemoRequest(null)}
                    aria-label="Close official notice"
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(255, 255, 255, 0.18)',
                      borderRadius: '50%',
                      width: 30,
                      height: 30,
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                      cursor: 'pointer',
                    }}
                  >
                    ✕
                  </button>
                </div>

                {/* Email Envelope Metadata */}
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 10,
                  padding: '12px 14px',
                  fontSize: 12,
                  lineHeight: 1.55,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                  marginBottom: 14,
                }}>
                  <div><span style={{ color: '#94A3B8' }}>From:</span> <b style={{ color: '#F8FAFC' }}>SafeGround Incident Command &lt;disaster.relief@karnataka.gov.in&gt;</b></div>
                  <div><span style={{ color: '#94A3B8' }}>To:</span> <b style={{ color: '#34D399' }}>{emailMemoRequest.requesterEmail}</b> <span style={{ color: '#E2E8F0' }}>({emailMemoRequest.requesterName})</span></div>
                  <div><span style={{ color: '#94A3B8' }}>Date:</span> <span style={{ color: '#E2E8F0' }}>{emailMemoRequest.emailNotificationTimestamp ? new Date(emailMemoRequest.emailNotificationTimestamp).toLocaleString() : new Date().toLocaleString()}</span></div>
                  <div>
                    <span style={{ color: '#94A3B8' }}>Subject:</span>{' '}
                    <b style={{ color: (emailMemoRequest.status === 'APPROVED' || emailMemoRequest.status === 'DISPATCHED') ? '#34D399' : '#F87171' }}>
                      {(emailMemoRequest.status === 'APPROVED' || emailMemoRequest.status === 'DISPATCHED')
                        ? `[URGENT DISPATCH] Bed Reservation & 108 Ambulance Confirmed — #${emailMemoRequest.id.slice(0, 8)}`
                        : `[OFFICIAL NOTICE] SafeGround Triage Decision & Redirection — #${emailMemoRequest.id.slice(0, 8)}`}
                    </b>
                  </div>
                </div>

                {/* Email Printable Memo Body */}
                <div style={{
                  background: 'rgba(0, 0, 0, 0.45)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: 12,
                  padding: '16px 18px',
                  fontSize: 12.5,
                  lineHeight: 1.6,
                  color: '#E2E8F0',
                }}>
                  <div style={{ textAlign: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: 10, marginBottom: 14 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#FBBF24', letterSpacing: 0.5 }}>
                      STATE NATURAL DISASTER MANAGEMENT CELL (KSNDMC) & BBMP
                    </div>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: '#FFFFFF', marginTop: 3 }}>
                      OFFICIAL EMERGENCY DISPATCH MEMORANDUM
                    </div>
                    <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>Token: {emailMemoRequest.id}</div>
                  </div>

                  <p style={{ margin: '0 0 10px', color: '#FFFFFF' }}>
                    Dear <b>{emailMemoRequest.requesterName}</b>,
                  </p>

                  {(emailMemoRequest.status === 'APPROVED' || emailMemoRequest.status === 'DISPATCHED') ? (
                    <>
                      <p style={{ margin: '0 0 12px' }}>
                        Your emergency distress request for <b>{emailMemoRequest.quantity}x {emailMemoRequest.resourceType}</b> in <b>{emailMemoRequest.zone} Zone</b> has been officially <b style={{ color: '#34D399' }}>{emailMemoRequest.status === 'DISPATCHED' ? 'DISPATCHED' : 'ACCEPTED'}</b>. Transport and facility reservations have been locked:
                      </p>

                      <div style={{
                        background: 'rgba(16, 185, 129, 0.08)',
                        border: '1px solid rgba(16, 185, 129, 0.28)',
                        borderRadius: 10,
                        padding: '12px 14px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                        gap: 10,
                        marginBottom: 12,
                      }}>
                        <div><span style={{ color: '#94A3B8', fontSize: 11 }}>Hospital:</span><br /><b style={{ color: '#FFFFFF' }}>{emailMemoRequest.allocatedHospital}</b></div>
                        <div><span style={{ color: '#94A3B8', fontSize: 11 }}>Reserved Bed:</span><br /><b style={{ color: '#34D399' }}>{emailMemoRequest.hospitalBedNumber}</b></div>
                        <div><span style={{ color: '#94A3B8', fontSize: 11 }}>Vehicle:</span><br /><b style={{ color: '#38BDF8' }}>{emailMemoRequest.dispatchVehicle}</b></div>
                        <div><span style={{ color: '#94A3B8', fontSize: 11 }}>Pilot Contact:</span><br /><b style={{ color: '#FBBF24' }}>{emailMemoRequest.driverName} ({emailMemoRequest.driverPhone})</b></div>
                        <div style={{ gridColumn: '1 / -1' }}><span style={{ color: '#94A3B8', fontSize: 11 }}>Estimated Arrival:</span><br /><b style={{ color: '#10B981', fontSize: 13.5 }}>{emailMemoRequest.dispatchEta || '12-15 mins'}</b></div>
                      </div>

                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.82)', marginBottom: 10 }}>
                        <b>Instructions:</b> Please ensure the patient is ready for transfer. Keep your phone ({emailMemoRequest.requesterPhone}) active. The unit has been dispatched directly to <b>{emailMemoRequest.address}</b>.
                      </div>
                    </>
                  ) : (
                    <>
                      <p style={{ margin: '0 0 12px' }}>
                        Your emergency request for <b>{emailMemoRequest.quantity}x {emailMemoRequest.resourceType}</b> was evaluated by the municipal emergency triage cell. In accordance with current quota protocols, hospital inpatient beds have been allocated to critical trauma cases.
                      </p>

                      <div style={{
                        background: 'rgba(239, 68, 68, 0.12)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: 10,
                        padding: '12px 14px',
                        marginBottom: 12,
                      }}>
                        <div style={{ color: '#F87171', fontWeight: 700, marginBottom: 3 }}>Designated Relief Redirection:</div>
                        <div style={{ color: '#FFFFFF', fontWeight: 600 }}>{emailMemoRequest.redirectShelter}</div>
                        {emailMemoRequest.actionNotes && (
                          <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.78)', marginTop: 4 }}>
                            Rationale: {emailMemoRequest.actionNotes}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {/* Digital Signature Footer */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 10, marginTop: 12 }}>
                    <div>
                      <div style={{ fontSize: 10.5, color: '#94A3B8' }}>Digitally Authenticated By:</div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#FFFFFF' }}>{emailMemoRequest.reviewedBy || 'BBMP Disaster Command'}</div>
                      <div style={{ fontSize: 10.5, color: '#34D399' }}>Verified Government Token • SafeGround Incident Grid</div>
                    </div>

                    <div style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 10, color: 'rgba(255,255,255,0.5)' }}>
                      <div>[BARCODE: BLR-{emailMemoRequest.id.slice(0, 8)}]</div>
                      <div>SECURE-VERIFIED-SHA256</div>
                    </div>
                  </div>
                </div>

                {/* Modal Actions */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                  <button
                    type="button"
                    disabled={emailSending}
                    onClick={async () => {
                      playClickSound()
                      setEmailSending(true)
                      try {
                        await sendEmergencyDispatchEmail(emailMemoRequest)
                        playSuccessSound()
                        toast.success('Dispatched to Inbox', `Official memorandum sent to ${emailMemoRequest.requesterEmail}`)
                      } catch {
                        toast.alert('Notice', 'Failed to dispatch email.')
                      } finally {
                        setEmailSending(false)
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '8px 14px',
                      borderRadius: 8,
                      background: 'rgba(56, 189, 248, 0.14)',
                      border: '1px solid rgba(56, 189, 248, 0.38)',
                      color: '#38BDF8',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: emailSending ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <Mail size={13} /> {emailSending ? 'Sending...' : `Send to Inbox`}
                  </button>

                  <button
                    onClick={() => {
                      toast.copy(emailMemoRequest.id)
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '8px 14px',
                      borderRadius: 8,
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.18)',
                      color: '#FFFFFF',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <Copy size={13} /> Copy Token
                  </button>

                  <button
                    onClick={() => setEmailMemoRequest(null)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 8,
                      background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                      border: 'none',
                      color: '#030604',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Close Receipt
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Emergency Request Modal (Portaled outside bento-card transform) */}
      {typeof document !== 'undefined' && createPortal(
        <EmergencyRequestModal
          isOpen={modalOpen}
          onClose={() => {
            setModalOpen(false)
            refresh()
          }}
        />,
        document.body
      )}
    </div>
  )
}
