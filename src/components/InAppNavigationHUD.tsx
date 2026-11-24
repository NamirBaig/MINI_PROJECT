import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Navigation, ArrowUp, CornerUpLeft, CornerUpRight, ArrowUpRight,
  ArrowUpLeft, ShieldAlert, ShieldCheck, MapPin, Volume2, VolumeX,
  X, ChevronRight, ChevronLeft, Flag, AlertTriangle
} from 'lucide-react'
import { type RouteInstruction, type ManeuverType } from '../services/safeRoutingService'
import { playAlertSound, playClickSound, playSuccessSound } from '../utils/audioFeedback'

interface InAppNavigationHUDProps {
  instructions: RouteInstruction[]
  currentStepIndex: number
  onChangeStep: (index: number) => void
  onExit: () => void
  etaMinutes: number
  distanceKm: number
  destinationName: string
  isSafeRoute: boolean
  hazardNotice?: string
}

export default function InAppNavigationHUD({
  instructions,
  currentStepIndex,
  onChangeStep,
  onExit,
  etaMinutes,
  distanceKm,
  destinationName,
  isSafeRoute,
  hazardNotice,
}: InAppNavigationHUDProps) {
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const currentStep = instructions[currentStepIndex] || instructions[0]
  const nextStep = instructions[currentStepIndex + 1]

  // Speak instruction aloud when step changes (Web Speech API)
  useEffect(() => {
    if (!currentStep) return
    if (voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel() // Stop any previous speech
        const speech = new SpeechSynthesisUtterance(currentStep.text)
        speech.rate = 1.05
        speech.pitch = 1.0
        speech.lang = 'en-IN' // Indian English pronunciation
        window.speechSynthesis.speak(speech)
      } catch (_err) {
        // Fallback gracefully
      }
    }

    if (currentStep.isSafetyWarning) {
      playAlertSound()
    } else {
      playClickSound()
    }
  }, [currentStepIndex, voiceEnabled])

  // Get maneuver icon based on type
  const renderManeuverIcon = (type: ManeuverType, size = 28) => {
    switch (type) {
      case 'turn-left':
        return <CornerUpLeft size={size} color="#FFFFFF" />
      case 'turn-right':
        return <CornerUpRight size={size} color="#FFFFFF" />
      case 'fork-left':
        return <ArrowUpLeft size={size} color="#FFFFFF" />
      case 'fork-right':
      case 'ramp-up':
      case 'merge':
        return <ArrowUpRight size={size} color="#FFFFFF" />
      case 'hazard-divert':
        return <AlertTriangle size={size} color="#FFFFFF" />
      case 'stop':
        return <MapPin size={size} color="#FEF08A" />
      case 'arrive':
        return <Flag size={size} color="#A7F3D0" />
      default:
        return <ArrowUp size={size} color="#FFFFFF" />
    }
  }

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 850,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '14px',
      boxSizing: 'border-box',
    }}>
      {/* ─── TOP: Clean High-Contrast Turn Banner ─── */}
      <motion.div
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -40, opacity: 0 }}
        style={{
          pointerEvents: 'auto',
          background: currentStep.isSafetyWarning
            ? '#B91C1C'
            : isSafeRoute
            ? '#065F46'
            : '#1E3A8A',
          color: '#FFFFFF',
          borderRadius: 16,
          boxShadow: '0 10px 30px -4px rgba(15, 23, 42, 0.25)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          padding: '14px 18px',
          maxWidth: '540px',
          width: '100%',
          margin: '0 auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              background: 'rgba(255,255,255,0.2)',
              fontSize: 10,
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: 6,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}>
              Step {currentStep.step} of {instructions.length}
            </span>

            {isSafeRoute ? (
              <span style={{ fontSize: 11, color: '#A7F3D0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={12} /> Safe Elevated Route
              </span>
            ) : (
              <span style={{ fontSize: 11, color: '#BFDBFE', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Navigation size={12} /> Direct Route
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setVoiceEnabled(!voiceEnabled)}
              title={voiceEnabled ? 'Mute Voice Directions' : 'Enable Voice Directions'}
              style={{
                background: voiceEnabled ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.3)',
                border: 'none',
                color: '#FFFFFF',
                borderRadius: '50%',
                width: 30,
                height: 30,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>

            <button
              type="button"
              onClick={onExit}
              title="Exit Turn-by-Turn Navigation"
              style={{
                background: 'rgba(0,0,0,0.35)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#FFFFFF',
                borderRadius: 8,
                padding: '4px 10px',
                fontSize: 11,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                cursor: 'pointer',
              }}
            >
              <X size={13} /> Exit
            </button>
          </div>
        </div>

        {/* Maneuver Icon + Distance + Text */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 4 }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: 'rgba(0, 0, 0, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            border: '1px solid rgba(255,255,255,0.15)',
          }}>
            {renderManeuverIcon(currentStep.maneuver, 24)}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: -0.3, lineHeight: 1.1 }}>
              {currentStep.distance}
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2, color: '#FFFFFF', lineHeight: 1.3 }}>
              {currentStep.text}
            </div>
          </div>
        </div>

        {/* Next Step Preview */}
        {nextStep && (
          <div style={{
            marginTop: 8,
            paddingTop: 8,
            borderTop: '1px solid rgba(255,255,255,0.15)',
            fontSize: 11,
            color: 'rgba(255,255,255,0.85)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}>
            <span style={{ fontWeight: 700, color: 'rgba(255,255,255,0.6)' }}>THEN:</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {nextStep.text}
            </span>
          </div>
        )}
      </motion.div>

      {/* ─── BOTTOM: Clean Luminous Navigation Telemetry Card ─── */}
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        style={{
          pointerEvents: 'auto',
          background: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          color: '#0F172A',
          borderRadius: 16,
          boxShadow: '0 12px 35px -4px rgba(15, 23, 42, 0.15), 0 2px 6px -1px rgba(15, 23, 42, 0.04)',
          border: '1px solid #E2E8F0',
          padding: '12px 18px',
          maxWidth: '540px',
          width: '100%',
          margin: '0 auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          {/* ETA & Distance */}
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 20, fontWeight: 800, color: isSafeRoute ? '#059669' : '#2563EB' }}>
                {etaMinutes} min
              </span>
              <span style={{ fontSize: 13, color: '#64748B', fontWeight: 600 }}>
                {distanceKm} km
              </span>
            </div>
            <div style={{ fontSize: 11, color: '#64748B', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>
              To: <b style={{ color: '#0F172A' }}>{destinationName}</b>
            </div>
          </div>

          {/* Stepper Buttons (Prev Step / Next Step) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              disabled={currentStepIndex <= 0}
              onClick={() => onChangeStep(Math.max(0, currentStepIndex - 1))}
              style={{
                padding: '7px 12px',
                borderRadius: 8,
                background: currentStepIndex > 0 ? '#F1F5F9' : '#F8FAFC',
                border: '1px solid #E2E8F0',
                color: currentStepIndex > 0 ? '#1E293B' : '#94A3B8',
                fontSize: 12,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                cursor: currentStepIndex > 0 ? 'pointer' : 'not-allowed',
              }}
            >
              <ChevronLeft size={14} /> Prev
            </button>

            <button
              type="button"
              disabled={currentStepIndex >= instructions.length - 1}
              onClick={() => {
                if (currentStepIndex < instructions.length - 1) {
                  onChangeStep(currentStepIndex + 1)
                } else {
                  playSuccessSound()
                  onExit()
                }
              }}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                background: currentStepIndex < instructions.length - 1
                  ? '#059669'
                  : '#2563EB',
                border: 'none',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)',
              }}
            >
              {currentStepIndex < instructions.length - 1 ? (
                <>Next Step <ChevronRight size={14} /></>
              ) : (
                <>Arrived ✓</>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
