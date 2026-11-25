import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  ShieldCheck, Radio, LogOut,
  Activity, Clock, Menu, AlertCircle
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { playClickSound } from '../utils/audioFeedback'
import type { WeatherData } from '../hooks/useWeather'
import { AnimatedWeatherIcon } from './AnimatedWeatherBadge'
import DivyangjanLifelineModal from './DivyangjanLifelineModal'
import { getActiveLifelineEvents, subscribeToLifelineEvents } from '../services/divyangjanService'

interface ExecutiveTopBarProps {
  user: any
  onSignOut: () => void
  weather: WeatherData
}

export default function ExecutiveTopBar({ user, onSignOut, weather }: ExecutiveTopBarProps) {
  const { currentRole } = useAuth()
  const isAuthority = currentRole !== 'citizen'
  const [timeStr, setTimeStr] = useState<string>('')
  const [lifelineOpen, setLifelineOpen] = useState(false)
  const [activeLifelineCount, setActiveLifelineCount] = useState<number>(() => getActiveLifelineEvents().length)

  useEffect(() => {
    setActiveLifelineCount(getActiveLifelineEvents().length)
    const unsub = subscribeToLifelineEvents(() => {
      setActiveLifelineCount(getActiveLifelineEvents().length)
    })
    return () => unsub()
  }, [])

  // Real-time ticking IST clock with proper interval and unmount cleanup
  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      const istTime = now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
      setTimeStr(`${istTime} IST`)
    }
    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  // Keyboard shortcut (Alt+A or Shift+A) for immediate inclusive access
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.altKey || e.shiftKey) && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault()
        setLifelineOpen(prev => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Resident'
  const roleTitle = user?.user_metadata?.role || (isAuthority ? 'Disaster Command' : 'Verified Resident')

  return (
    <header
      className="executive-topbar"
      style={{
        height: '42px',
        maxWidth: '100vw',
        overflowX: 'auto',
        background: '#FFFFFF',
        borderBottom: '1px solid #E2E8F0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        position: 'sticky',
        top: 0,
        zIndex: 85,
        fontSize: '12px',
        color: '#0F172A',
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
      }}
    >
      {/* ─── Left: City Telemetry & Status ────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Navigation Menu Trigger */}
        <motion.button
          whileHover={{ scale: 1.05, background: '#F8FAFC' }}
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            playClickSound()
            window.dispatchEvent(new CustomEvent('toggle-sidebar'))
          }}
          title="Toggle Navigation Menu (or hover leftmost edge)"
          style={{
            background: 'transparent',
            border: '1px solid #E2E8F0',
            borderRadius: 7,
            padding: '3px 8px',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
            color: '#334155',
            fontSize: '11px',
            fontWeight: 600,
          }}
        >
          <Menu size={13} color="#059669" />
          <span>Menu</span>
        </motion.button>

        {/* Divyangjan Active Signal Alert Badge for Authorities */}
        {activeLifelineCount > 0 && (
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            onClick={() => {
              playClickSound()
              window.location.href = '/resources'
            }}
            title={`${activeLifelineCount} vulnerable citizen(s) currently broadcasting assistive lifeline rescue signals`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              padding: '3px 8px',
              borderRadius: 20,
              color: '#DC2626',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#DC2626', display: 'inline-block' }} />
            <span>♿ {activeLifelineCount} Lifeline Signal{activeLifelineCount > 1 ? 's' : ''}</span>
          </motion.div>
        )}

        {/* Status indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: '#059669',
              display: 'inline-block',
              animation: 'pulse 2s infinite ease-in-out',
            }}
          />
          <span style={{ fontWeight: 600, letterSpacing: '0.02em', color: '#047857', fontSize: '11px' }}>
            STATUS: NORMAL • ALL CLEAR
          </span>
        </div>

        <span style={{ color: '#E2E8F0' }}>|</span>

        {/* Real-time IST Clock */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#334155', fontFamily: 'monospace', fontSize: '11px' }}>
          <Clock size={13} color="#059669" />
          <span style={{ fontWeight: 600, letterSpacing: '0.04em' }}>{timeStr || '01:00:00 IST'}</span>
        </div>

        <span style={{ color: '#E2E8F0' }}>|</span>

        {/* Weather & Civic Summary */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#475569', fontSize: '11px' }}>
          <AnimatedWeatherIcon condition={weather?.condition || 'Rainy'} size={15} />
          <span><b>{weather?.currentTemp ?? 28}°C</b> {weather?.condition || 'Rainy'}</span>
          <span style={{ color: '#CBD5E1' }}>•</span>
          <span>🌧️ <b>{weather?.rainfall24h ?? 24} mm</b></span>
          <span style={{ color: '#CBD5E1' }}>•</span>
          <span>📍 <b>3 Underpasses Monitored</b> (Silk Board, Marathahalli, Hebbal)</span>
        </div>
      </div>

      {/* ─── Right: User Badge & Actions ────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {/* User Identity */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 6,
            padding: '3px 8px',
            color: '#1E293B',
            fontSize: '11px',
          }}
        >
          <div style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: isAuthority ? '#0284C7' : '#059669',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '10px',
            fontWeight: 700,
          }}>
            {displayName.charAt(0)}
          </div>
          <span style={{ fontWeight: 600 }}>{displayName}</span>
          <span style={{
            color: isAuthority ? '#0369A1' : '#047857',
            background: isAuthority ? '#E0F2FE' : '#ECFDF5',
            padding: '1px 6px',
            borderRadius: 4,
            fontSize: '10px',
            fontWeight: 600,
          }}>
            {isAuthority ? 'DISASTER COMMAND' : 'CITIZEN'}
          </span>
        </div>

        {/* Divyangjan Inclusive Lifeline Trigger */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            playClickSound()
            setLifelineOpen(true)
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            borderRadius: 6,
            padding: '4px 10px',
            color: '#065F46',
            cursor: 'pointer',
            fontSize: '11px',
            fontWeight: 600,
          }}
          title="Open Inclusive Divyangjan Assistive Suite (Shortcut: Alt+A)"
        >
          <span style={{ fontSize: 13 }}>♿</span>
          <span>Divyangjan Lifeline</span>
        </motion.button>

        {/* Sign Out Button */}
        <motion.button
          whileHover={{ scale: 1.03, background: '#FEE2E2' }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            playClickSound()
            onSignOut()
          }}
          title="Sign Out"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            background: '#FFF1F2',
            border: '1px solid #FECDD3',
            borderRadius: 6,
            padding: '4px 9px',
            color: '#E11D48',
            cursor: 'pointer',
            fontSize: '11px',
            fontWeight: 600,
          }}
        >
          <LogOut size={12} />
          <span>Exit</span>
        </motion.button>
      </div>

      {/* Divyangjan Inclusive Disaster Assistance Suite Modal */}
      <DivyangjanLifelineModal
        isOpen={lifelineOpen}
        onClose={() => setLifelineOpen(false)}
      />
    </header>
  )
}
