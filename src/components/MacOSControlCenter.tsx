import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Volume2,
  VolumeX,
  Radio,
  Moon,
  Sun,
  ShieldAlert,
  Wifi,
  Activity,
  Sliders,
  X,
  BatteryCharging,
  Zap,
} from 'lucide-react'
import { playClickSound, playAlertSound } from '../utils/audioFeedback'
import { safeStorage } from '../utils/security'

interface MacOSControlCenterProps {
  isOpen: boolean
  onClose: () => void
  onOpenLifeline: () => void
}

export default function MacOSControlCenter({
  isOpen,
  onClose,
  onOpenLifeline,
}: MacOSControlCenterProps) {
  const [volume, setVolume] = useState<number>(() => safeStorage.get('safeground_volume', 85))
  const [pollingRate, setPollingRate] = useState<'5s' | '15s' | '60s'>(() =>
    safeStorage.get('safeground_poll_rate', '15s')
  )
  const [emergencyMode, setEmergencyMode] = useState<boolean>(() =>
    safeStorage.get('safeground_emergency_mode', false)
  )
  const [nightRadar, setNightRadar] = useState<boolean>(() =>
    safeStorage.get('safeground_night_radar', false)
  )

  useEffect(() => {
    safeStorage.set('safeground_volume', volume)
  }, [volume])

  useEffect(() => {
    safeStorage.set('safeground_poll_rate', pollingRate)
  }, [pollingRate])

  useEffect(() => {
    safeStorage.set('safeground_emergency_mode', emergencyMode)
  }, [emergencyMode])

  useEffect(() => {
    safeStorage.set('safeground_night_radar', nightRadar)
  }, [nightRadar])

  // Handle escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 96,
              background: 'transparent',
            }}
          />

          {/* macOS Control Center Popover */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            style={{
              position: 'fixed',
              top: 36,
              right: 14,
              width: 320,
              zIndex: 97,
              background: 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(35px) saturate(200%)',
              WebkitBackdropFilter: 'blur(35px) saturate(200%)',
              border: '0.5px solid rgba(60, 60, 67, 0.18)',
              borderRadius: 20,
              boxShadow: '0 20px 50px -6px rgba(0, 0, 0, 0.16), 0 4px 16px rgba(0, 0, 0, 0.06)',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              color: '#000000',
              fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
              userSelect: 'none',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 4,
                borderBottom: '0.5px solid rgba(60, 60, 67, 0.1)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sliders size={14} color="#007AFF" />
                <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: -0.2 }}>
                  macOS Control Center
                </span>
              </div>
              <button
                onClick={onClose}
                aria-label="Close Control Center"
                style={{
                  background: 'rgba(120, 120, 128, 0.12)',
                  border: 'none',
                  borderRadius: '50%',
                  width: 20,
                  height: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#8E8E93',
                }}
              >
                <X size={12} strokeWidth={2.5} />
              </button>
            </div>

            {/* Top Grid: Mesh Status & Emergency Mode */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {/* Telemetry Mesh Card */}
              <div
                style={{
                  background: '#FFFFFF',
                  borderRadius: 14,
                  padding: '10px 12px',
                  border: '0.5px solid rgba(60, 60, 67, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: '#E0F2FE',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#0284C7',
                    }}
                  >
                    <Wifi size={14} />
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700 }}>Telemetry Mesh</span>
                </div>
                <div style={{ fontSize: 10, color: '#34C759', fontWeight: 700 }}>
                  ● 19 Stations Live
                </div>
                <div style={{ fontSize: 9.5, color: '#8E8E93' }}>Latency: 28ms (BBMP)</div>
              </div>

              {/* Emergency Mode Toggle Card */}
              <div
                onClick={() => {
                  playAlertSound()
                  setEmergencyMode((prev) => !prev)
                }}
                style={{
                  background: emergencyMode ? '#FFF2F2' : '#FFFFFF',
                  borderRadius: 14,
                  padding: '10px 12px',
                  border: emergencyMode
                    ? '0.5px solid #FECACA'
                    : '0.5px solid rgba(60, 60, 67, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: emergencyMode ? '#FF3B30' : '#F1F5F9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: emergencyMode ? '#FFFFFF' : '#64748B',
                    }}
                  >
                    <ShieldAlert size={14} />
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700 }}>SOS Priority</span>
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: emergencyMode ? '#DC2626' : '#64748B',
                    fontWeight: 700,
                  }}
                >
                  {emergencyMode ? 'Active Override' : 'Standard Watch'}
                </div>
                <div style={{ fontSize: 9.5, color: '#8E8E93' }}>
                  {emergencyMode ? 'All alerts unmuted' : 'Balanced noise'}
                </div>
              </div>
            </div>

            {/* Slider 1: Alert Sound & Siren Volume */}
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: 14,
                padding: '10px 12px',
                border: '0.5px solid rgba(60, 60, 67, 0.1)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#000000' }}>
                  Alert & Siren Volume
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#8E8E93' }}>{volume}%</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {volume === 0 ? <VolumeX size={15} color="#8E8E93" /> : <Volume2 size={15} color="#007AFF" />}
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  style={{
                    flex: 1,
                    accentColor: '#007AFF',
                    height: 5,
                    cursor: 'pointer',
                  }}
                />
              </div>
            </div>

            {/* Slider 2: Telemetry Polling Rate */}
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: 14,
                padding: '10px 12px',
                border: '0.5px solid rgba(60, 60, 67, 0.1)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#000000' }}>
                  Sensor Polling Frequency
                </span>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#059669' }}>
                  {pollingRate === '5s' ? '⚡ Real-Time' : pollingRate === '15s' ? 'Standard' : 'Eco'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                {(['5s', '15s', '60s'] as const).map((rate) => (
                  <button
                    key={rate}
                    onClick={() => {
                      playClickSound()
                      setPollingRate(rate)
                    }}
                    style={{
                      padding: '5px 8px',
                      borderRadius: 8,
                      border: 'none',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: pollingRate === rate ? '#007AFF' : '#F2F2F7',
                      color: pollingRate === rate ? '#FFFFFF' : '#000000',
                      transition: 'all 0.12s ease',
                    }}
                  >
                    {rate}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Actions Row: Night Radar + Divyangjan Lifeline */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {/* Night Radar */}
              <button
                onClick={() => {
                  playClickSound()
                  setNightRadar((prev) => !prev)
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: 14,
                  background: nightRadar ? '#1C1C1E' : '#FFFFFF',
                  color: nightRadar ? '#FFFFFF' : '#000000',
                  border: '0.5px solid rgba(60, 60, 67, 0.1)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {nightRadar ? <Moon size={15} color="#FFCC00" /> : <Sun size={15} color="#FF9500" />}
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700 }}>Night Radar</div>
                  <div style={{ fontSize: 9.5, color: nightRadar ? '#AEAEB2' : '#8E8E93' }}>
                    {nightRadar ? 'Dim Contrast' : 'Default'}
                  </div>
                </div>
              </button>

              {/* Divyangjan Shortcut */}
              <button
                onClick={() => {
                  playClickSound()
                  onClose()
                  onOpenLifeline()
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: 14,
                  background: '#F0FDF4',
                  color: '#166534',
                  border: '0.5px solid #86EFAC',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span style={{ fontSize: 16 }}>♿</span>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800 }}>Lifeline Suite</div>
                  <div style={{ fontSize: 9.5, color: '#15803D' }}>Assistive SOS</div>
                </div>
              </button>
            </div>

            {/* Footer: System Telemetry */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 6,
                borderTop: '0.5px solid rgba(60, 60, 67, 0.1)',
                fontSize: 10,
                color: '#8E8E93',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Zap size={11} color="#34C759" />
                <span>KSNDMC Hydro-Grid</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <BatteryCharging size={11} color="#34C759" />
                <span>Station Battery 98%</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
