import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { playClickSound, playAlertSound, playSuccessSound } from '../utils/audioFeedback'
import { RotateCcw, Minimize2 } from 'lucide-react'

interface MacOSWindowProps {
  id?: string
  title: string
  subtitle?: string
  children: React.ReactNode
  defaultMinimized?: boolean
  className?: string
  style?: React.CSSProperties
  rightActions?: React.ReactNode
  onCloseCallback?: () => void
}

export default function MacOSWindow({
  title,
  subtitle,
  children,
  defaultMinimized = false,
  className = '',
  style = {},
  rightActions,
  onCloseCallback,
}: MacOSWindowProps) {
  const [isClosed, setIsClosed] = useState(false)
  const [isMinimized, setIsMinimized] = useState(defaultMinimized)
  const [isMaximized, setIsMaximized] = useState(false)
  const [trafficHovered, setTrafficHovered] = useState(false)

  // Escape key exits fullscreen theater mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMaximized) {
        setIsMaximized(false)
        playClickSound()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMaximized])

  // Prevent background scroll when maximized
  useEffect(() => {
    if (isMaximized) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMaximized])

  const handleClose = () => {
    playAlertSound()
    setIsClosed(true)
    setIsMaximized(false)
    onCloseCallback?.()
  }

  const handleMinimize = () => {
    playClickSound()
    if (isMaximized) setIsMaximized(false)
    setIsMinimized((prev) => !prev)
  }

  const handleMaximize = () => {
    playSuccessSound()
    if (isMinimized) setIsMinimized(false)
    setIsMaximized((prev) => !prev)
  }

  const handleRestore = () => {
    playSuccessSound()
    setIsClosed(false)
    setIsMinimized(false)
  }

  // If window was closed, render a sleek macOS restoration capsule
  if (isClosed) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          borderRadius: 16,
          background: 'rgba(255, 255, 255, 0.85)',
          border: '1px dashed rgba(60, 60, 67, 0.25)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          margin: '12px 0',
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span style={{ fontSize: 13, flexShrink: 0 }}>🔴</span>
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: '#3C3C43',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {title} — <span style={{ color: '#8E8E93', fontWeight: 500 }}>Window Dismissed</span>
          </span>
        </div>

        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={handleRestore}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: '5px 12px',
            borderRadius: 10,
            background: '#007AFF',
            color: '#FFFFFF',
            border: 'none',
            fontSize: 11.5,
            fontWeight: 700,
            cursor: 'pointer',
            flexShrink: 0,
            boxShadow: '0 2px 6px rgba(0, 122, 255, 0.3)',
          }}
        >
          <RotateCcw size={12} strokeWidth={2.5} />
          <span>Restore Window</span>
        </motion.button>
      </motion.div>
    )
  }

  const windowCard = (
    <motion.div
      layout
      transition={{ type: 'spring', damping: 28, stiffness: 320 }}
      className={`macos-window-container ${className}`}
      style={{
        background: '#FFFFFF',
        borderRadius: 20,
        border: '0.5px solid rgba(60, 60, 67, 0.14)',
        boxShadow: isMaximized
          ? '0 25px 80px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(0, 0, 0, 0.08)'
          : '0 4px 20px -2px rgba(0, 0, 0, 0.04)',
        overflow: 'hidden',
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
        ...style,
        ...(isMaximized
          ? {
              position: 'fixed',
              top: 'clamp(10px, 2vh, 20px)',
              left: 'clamp(10px, 2vw, 24px)',
              right: 'clamp(10px, 2vw, 24px)',
              bottom: 'clamp(10px, 2vh, 20px)',
              zIndex: 9999,
              maxHeight: 'calc(100vh - clamp(20px, 4vh, 40px))',
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
            }
          : {}),
      }}
    >
      {/* ─── macOS Title Bar with Traffic Lights ───────── */}
      <div
        className="macos-titlebar"
        onDoubleClick={handleMaximize}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '9px 14px',
          borderBottom: isMinimized ? 'none' : '0.5px solid rgba(60, 60, 67, 0.1)',
          background: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          userSelect: 'none',
          cursor: isMinimized ? 'pointer' : 'default',
          flexShrink: 0,
        }}
        onClick={isMinimized ? handleMinimize : undefined}
      >
        {/* Traffic Light Cluster with Authentic Hover Micro-Symbols */}
        <div
          onMouseEnter={() => setTrafficHovered(true)}
          onMouseLeave={() => setTrafficHovered(false)}
          onClick={(e) => e.stopPropagation()}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            width: 70,
            cursor: 'pointer',
          }}
        >
          {/* 🔴 Red: Close / Dismiss Window */}
          <motion.button
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleClose}
            title="Close / Dismiss Window (Restore anytime)"
            aria-label="Close window"
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: '#FF5F56',
              border: '0.5px solid #E0443E',
              cursor: 'pointer',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#4C0000',
              fontSize: 8,
              fontWeight: 900,
              lineHeight: 1,
            }}
          >
            {trafficHovered && <span>✕</span>}
          </motion.button>

          {/* 🟡 Yellow: Minimize / Collapse Window */}
          <motion.button
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleMinimize}
            title={isMinimized ? 'Expand Window (+)' : 'Minimize Window (–)'}
            aria-label={isMinimized ? 'Expand window' : 'Minimize window'}
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: '#FFBD2E',
              border: '0.5px solid #DEA123',
              cursor: 'pointer',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#5C3C00',
              fontSize: 8,
              fontWeight: 900,
              lineHeight: 1,
            }}
          >
            {trafficHovered && <span>{isMinimized ? '+' : '–'}</span>}
          </motion.button>

          {/* 🟢 Green: Maximize / Theater Mode */}
          <motion.button
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleMaximize}
            title={isMaximized ? 'Exit Fullscreen Mode (Esc)' : 'Enter Fullscreen Theater Mode (⤢)'}
            aria-label={isMaximized ? 'Exit fullscreen' : 'Maximize window'}
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: '#27C93F',
              border: '0.5px solid #1AAB29',
              cursor: 'pointer',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#00330A',
              fontSize: 7,
              fontWeight: 900,
              lineHeight: 1,
            }}
          >
            {trafficHovered && <span>{isMaximized ? '⤡' : '⤢'}</span>}
          </motion.button>
        </div>

        {/* Centered Window Title */}
        <div style={{ textAlign: 'center', flex: 1, minWidth: 0, padding: '0 8px' }}>
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              color: '#1C1C1E',
              letterSpacing: -0.2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: 'inline-block',
              maxWidth: '100%',
            }}
          >
            {title}
          </span>
          {subtitle && (
            <span style={{ fontSize: 10.5, color: '#8E8E93', marginLeft: 6 }}>
              • {subtitle}
            </span>
          )}

          {isMinimized && (
            <span
              style={{
                marginLeft: 8,
                fontSize: 9.5,
                fontWeight: 700,
                color: '#D97706',
                background: '#FEF3C7',
                padding: '2px 6px',
                borderRadius: 6,
              }}
            >
              🟡 Minimized (Click to expand)
            </span>
          )}

          {isMaximized && (
            <span
              style={{
                marginLeft: 8,
                fontSize: 9.5,
                fontWeight: 700,
                color: '#059669',
                background: '#ECFDF5',
                padding: '2px 6px',
                borderRadius: 6,
              }}
            >
              🟢 Fullscreen Theater Mode (Esc to Exit)
            </span>
          )}
        </div>

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 70, justifyContent: 'flex-end' }}>
          {isMaximized && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={handleMaximize}
              style={{
                background: '#F2F2F7',
                border: '0.5px solid rgba(60, 60, 67, 0.15)',
                borderRadius: 8,
                padding: '4px 8px',
                fontSize: 11,
                fontWeight: 600,
                color: '#1C1C1E',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Minimize2 size={12} />
              <span>Exit Fullscreen</span>
            </motion.button>
          )}
          {rightActions}
        </div>
      </div>

      {/* ─── Window Body Content ───────────────────────── */}
      <AnimatePresence initial={false}>
        {!isMinimized && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{
              padding: isMaximized ? '24px' : '16px',
              overflowY: isMaximized ? 'auto' : 'visible',
              overflowX: 'hidden',
              flex: 1,
            }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )

  return (
    <>
      {/* Fullscreen Backdrop Blur Overlay */}
      <AnimatePresence>
        {isMaximized && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleMaximize}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9998,
              background: 'rgba(0, 0, 0, 0.5)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
            }}
          />
        )}
      </AnimatePresence>

      {windowCard}
    </>
  )
}
