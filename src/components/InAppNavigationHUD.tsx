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
  const renderManeuverIcon = (type: ManeuverType, size = 30) => {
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
        return <AlertTriangle size={size} color="#EF4444" />
      case 'stop':
        return <MapPin size={size} color="#FDE047" />
      case 'arrive':
        return <Flag size={size} color="#34D399" />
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
      padding: '12px',
      boxSizing: 'border-box',
    }}>
      {/* ─── TOP: Google Maps Navigation Turn Banner ─── */}
      <motion.div
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -60, opacity: 0 }}
        style={{
          pointerEvents: 'auto',
          background: currentStep.isSafetyWarning
            ? 'linear-gradient(135deg, #7F1D1D 0%, #991B1B 100%)'
            : isSafeRoute
            ? 'linear-gradient(135deg, #065F46 0%, #047857 100%)'
            : 'linear-gradient(135deg, #1E40AF 0%, #1D4ED8 100%)',
          color: '#FFFFFF',
          borderRadius: 18,
          boxShadow: '0 12px 35px rgba(0,0,0,0.65), 0 0 2px rgba(255,255,255,0.3)',
          border: '1.5px solid rgba(255, 255, 255, 0.25)',
          padding: '14px 18px',
          maxWidth: '560px',
          width: '100%',
          margin: '0 auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              background: 'rgba(255,255,255,0.2)',
              fontSize: 10,
              fontWeight: 900,
              padding: '2px 8px',
              borderRadius: 10,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}>
              Step {currentStep.step} of {instructions.length}
            </span>

            {isSafeRoute ? (
              <span style={{ fontSize: 10, color: '#A7F3D0', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={12} /> High-Ground Safe Path
              </span>
            ) : (
              <span style={{ fontSize: 10, color: '#BFDBFE', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Navigation size={12} /> Direct Road Corridor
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
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>

            <button
              type="button"
              onClick={onExit}
              title="Exit Turn-by-Turn Navigation"
              style={{
                background: 'rgba(0,0,0,0.45)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#FFFFFF',
                borderRadius: 16,
                padding: '4px 10px',
                fontSize: 11,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                cursor: 'pointer',
              }}
            >
              <X size={14} /> Exit
            </button>
          </div>
        </div>

        {/* Maneuver Icon + Distance + Text */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 4 }}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: 'rgba(0, 0, 0, 0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            border: '1px solid rgba(255,255,255,0.15)',
          }}>
            {renderManeuverIcon(currentStep.maneuver, 26)}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: -0.5, lineHeight: 1.1 }}>
              {currentStep.distance}
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2, color: '#FFFFFF', lineHeight: 1.3 }}>
              {currentStep.text}
            </div>
          </div>
        </div>

        {/* Next Step Preview */}
        {nextStep && (
          <div style={{
            marginTop: 10,
            paddingTop: 8,
            borderTop: '1px solid rgba(255,255,255,0.15)',
            fontSize: 11,
            color: 'rgba(255,255,255,0.85)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}>
            <span style={{ fontWeight: 800, color: 'rgba(255,255,255,0.6)' }}>THEN:</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {nextStep.text}
            </span>
          </div>
        )}
      </motion.div>

      {/* ─── BOTTOM: Navigation Telemetry Bar & Step Controls ─── */}
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        style={{
          pointerEvents: 'auto',
          background: 'rgba(10, 18, 14, 0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          color: '#FFFFFF',
          borderRadius: 20,
          boxShadow: '0 14px 40px rgba(0,0,0,0.8)',
          border: '1.5px solid rgba(255, 255, 255, 0.15)',
          padding: '12px 18px',
          maxWidth: '560px',
          width: '100%',
          margin: '0 auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          {/* ETA & Distance */}
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 22, fontWeight: 900, color: isSafeRoute ? '#34D399' : '#60A5FA' }}>
                {etaMinutes} min
              </span>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>
                {distanceKm} km
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>
              To: <b style={{ color: '#FFFFFF' }}>{destinationName}</b>
            </div>
          </div>

          {/* Stepper Buttons (Prev Step / Next Step) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              disabled={currentStepIndex <= 0}
              onClick={() => onChangeStep(Math.max(0, currentStepIndex - 1))}
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                background: currentStepIndex > 0 ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.15)',
                color: currentStepIndex > 0 ? '#FFFFFF' : 'rgba(255,255,255,0.3)',
                fontSize: 11,
                fontWeight: 800,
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
                padding: '8px 14px',
                borderRadius: 10,
                background: currentStepIndex < instructions.length - 1
                  ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                  : 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
                border: 'none',
                color: '#030604',
                fontSize: 12,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                cursor: 'pointer',
                boxShadow: '0 0 14px rgba(16, 185, 129, 0.4)',
              }}
            >
              {currentStepIndex < instructions.length - 1 ? (
                <>Next <ChevronRight size={14} /></>
              ) : (
                <>Arrive ✓</>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
