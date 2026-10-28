import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CloudRain, Zap, Cloud, Wind, Sun, Moon,
  ChevronDown, Sparkles, Sliders, Volume2
} from 'lucide-react'
import { playClickSound, playSuccessSound } from '../utils/audioFeedback'
import type { WeatherOverlayMode, WeatherIntensity } from './MapWeatherCanvasOverlay'

interface MapWeatherIslandProps {
  currentMode: WeatherOverlayMode
  onSelectMode: (mode: WeatherOverlayMode) => void
  intensity: WeatherIntensity
  onSelectIntensity: (intensity: WeatherIntensity) => void
  currentTemp?: number
  conditionText?: string
}

export default function MapWeatherIsland({
  currentMode,
  onSelectMode,
  intensity,
  onSelectIntensity,
  currentTemp = 24,
  conditionText = 'Light Rain',
}: MapWeatherIslandProps) {
  const [expanded, setExpanded] = useState(false)

  const weatherModes: {
    id: WeatherOverlayMode
    label: string
    icon: any
    color: string
    accentBg: string
    description: string
  }[] = [
    {
      id: 'rain',
      label: 'Rain',
      icon: CloudRain,
      color: '#38BDF8',
      accentBg: 'rgba(56, 189, 248, 0.25)',
      description: 'Dynamic monsoon raindrops & puddle splash ripples',
    },
    {
      id: 'storm',
      label: 'Storm',
      icon: Zap,
      color: '#A78BFA',
      accentBg: 'rgba(167, 139, 250, 0.25)',
      description: 'Heavy precipitation & randomized lightning sheet flashes',
    },
    {
      id: 'clouds',
      label: 'Mist',
      icon: Cloud,
      color: '#94A3B8',
      accentBg: 'rgba(148, 163, 184, 0.25)',
      description: 'Drifting atmospheric fog & organic cloud layers',
    },
    {
      id: 'wind',
      label: 'Breeze',
      icon: Wind,
      color: '#34D399',
      accentBg: 'rgba(52, 211, 153, 0.25)',
      description: 'Smooth aerodynamic wind streamlines across Bengaluru',
    },
    {
      id: 'sunny',
      label: 'Solar',
      icon: Sun,
      color: '#FBBF24',
      accentBg: 'rgba(251, 191, 36, 0.25)',
      description: 'Warm golden lens flares & urban heatwave shimmer',
    },
    {
      id: 'night',
      label: 'Night',
      icon: Moon,
      color: '#818CF8',
      accentBg: 'rgba(129, 140, 248, 0.25)',
      description: 'Velvet midnight ambiance with twinkling stars',
    },
  ]

  const activeMeta = weatherModes.find(m => m.id === currentMode) || weatherModes[0]
  const ActiveIcon = activeMeta.icon

  return (
    <div
      style={{
        position: 'absolute',
        top: 14,
        right: 14,
        zIndex: 500,
        pointerEvents: 'auto',
      }}
    >
      <motion.div
        layout
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        style={{
          background: 'rgba(10, 18, 14, 0.88)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          borderRadius: 22,
          boxShadow: '0 12px 35px rgba(0, 0, 0, 0.6), 0 0 20px rgba(56, 189, 248, 0.15)',
          overflow: 'hidden',
          minWidth: expanded ? 290 : 210,
        }}
      >
        {/* Main Header Pill */}
        <div
          onClick={() => {
            playClickSound()
            setExpanded(!expanded)
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '8px 14px',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <motion.div
              animate={{ rotate: currentMode === 'wind' ? 360 : 0, scale: [1, 1.15, 1] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: activeMeta.accentBg,
                border: `1.5px solid ${activeMeta.color}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeMeta.color,
                boxShadow: `0 0 10px ${activeMeta.color}66`,
              }}
            >
              <ActiveIcon size={15} />
            </motion.div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: '#FFFFFF' }}>
                  {currentTemp}°C
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: activeMeta.color }}>
                  • {activeMeta.label}
                </span>
              </div>
              <div style={{ fontSize: 9.5, color: 'rgba(255, 255, 255, 0.65)' }}>
                Bengaluru Live Weather Lens
              </div>
            </div>
          </div>

          <motion.div
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            style={{ color: 'rgba(255, 255, 255, 0.6)' }}
          >
            <ChevronDown size={15} />
          </motion.div>
        </div>

        {/* Expandable Snap / Bump Style Weather Lens Bar */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              style={{
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                padding: '12px 14px 14px',
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 800, color: '#A7F3D0', letterSpacing: '0.06em', marginBottom: 8 }}>
                SELECT WEATHER OVERLAY LENS
              </div>

              {/* Grid of Weather Modes */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 6,
                  marginBottom: 12,
                }}
              >
                {weatherModes.map(item => {
                  const Icon = item.icon
                  const isSelected = item.id === currentMode

                  return (
                    <motion.button
                      key={item.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        playSuccessSound()
                        onSelectMode(item.id)
                      }}
                      style={{
                        padding: '8px 6px',
                        borderRadius: 12,
                        border: isSelected
                          ? `1.5px solid ${item.color}`
                          : '1px solid rgba(255, 255, 255, 0.08)',
                        background: isSelected
                          ? item.accentBg
                          : 'rgba(255, 255, 255, 0.04)',
                        color: isSelected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.7)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <Icon size={16} color={item.color} />
                      <span style={{ fontSize: 10.5, fontWeight: isSelected ? 800 : 600 }}>
                        {item.label}
                      </span>
                    </motion.button>
                  )
                })}
              </div>

              {/* Intensity Control */}
              {(currentMode === 'rain' || currentMode === 'storm' || currentMode === 'wind' || currentMode === 'clouds') && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 10, color: 'rgba(255, 255, 255, 0.65)', fontWeight: 600 }}>
                      Intensity Level:
                    </span>
                    <span style={{ fontSize: 10, color: activeMeta.color, fontWeight: 800, textTransform: 'capitalize' }}>
                      {intensity === 'heavy' ? 'Monsoon Peak' : intensity}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 4 }}>
                    {(['light', 'moderate', 'heavy'] as WeatherIntensity[]).map(lvl => (
                      <button
                        key={lvl}
                        onClick={() => {
                          playClickSound()
                          onSelectIntensity(lvl)
                        }}
                        style={{
                          flex: 1,
                          padding: '5px 0',
                          fontSize: 9.5,
                          fontWeight: 700,
                          borderRadius: 8,
                          border: 'none',
                          background: intensity === lvl ? activeMeta.color : 'rgba(255, 255, 255, 0.08)',
                          color: intensity === lvl ? '#000000' : '#FFFFFF',
                          cursor: 'pointer',
                          textTransform: 'capitalize',
                        }}
                      >
                        {lvl === 'heavy' ? 'Heavy' : lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Lens Description Tagline */}
              <div
                style={{
                  marginTop: 10,
                  fontSize: 10,
                  color: 'rgba(255, 255, 255, 0.6)',
                  lineHeight: 1.4,
                  background: 'rgba(0, 0, 0, 0.3)',
                  padding: '6px 8px',
                  borderRadius: 8,
                }}
              >
                💡 {activeMeta.description}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
