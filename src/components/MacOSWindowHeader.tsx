import React from 'react'
import { motion } from 'framer-motion'
import { playClickSound } from '../utils/audioFeedback'

interface MacOSWindowHeaderProps {
  title: string
  subtitle?: string
  onClose?: () => void
  onMinimize?: () => void
  onMaximize?: () => void
  isMinimized?: boolean
  rightActions?: React.ReactNode
}

export default function MacOSWindowHeader({
  title,
  subtitle,
  onClose,
  onMinimize,
  onMaximize,
  isMinimized = false,
  rightActions,
}: MacOSWindowHeaderProps) {
  const [hovered, setHovered] = React.useState(false)

  return (
    <div
      className="macos-window-header"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 12px',
        borderBottom: '0.5px solid rgba(60, 60, 67, 0.1)',
        background: 'rgba(255, 255, 255, 0.65)',
        borderRadius: '16px 16px 0 0',
        userSelect: 'none',
      }}
    >
      {/* macOS Traffic Lights (🔴 🟡 🟢) */}
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ display: 'flex', alignItems: 'center', gap: 7, width: 64 }}
      >
        {/* Red: Close / Dismiss */}
        <motion.button
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            playClickSound()
            onClose?.()
          }}
          title={onClose ? 'Dismiss / Close' : undefined}
          style={{
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: '#FF5F56',
            border: '0.5px solid #E0443E',
            cursor: onClose ? 'pointer' : 'default',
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
          {hovered && <span>✕</span>}
        </motion.button>

        {/* Yellow: Minimize */}
        <motion.button
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            playClickSound()
            onMinimize?.()
          }}
          title={onMinimize ? (isMinimized ? 'Expand' : 'Collapse') : undefined}
          style={{
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: '#FFBD2E',
            border: '0.5px solid #DEA123',
            cursor: onMinimize ? 'pointer' : 'default',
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
          {hovered && <span>{isMinimized ? '+' : '–'}</span>}
        </motion.button>

        {/* Green: Maximize / Theater Mode */}
        <motion.button
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            playClickSound()
            onMaximize?.()
          }}
          title={onMaximize ? 'Toggle Theater Mode' : undefined}
          style={{
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: '#27C93F',
            border: '0.5px solid #1AAB29',
            cursor: onMaximize ? 'pointer' : 'default',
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
          {hovered && <span>⤢</span>}
        </motion.button>
      </div>

      {/* Centered Window Title */}
      <div style={{ textAlign: 'center', flex: 1, minWidth: 0, padding: '0 8px' }}>
        <span
          style={{
            fontSize: 12,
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
          <span style={{ fontSize: 10, color: '#8E8E93', marginLeft: 6 }}>
            • {subtitle}
          </span>
        )}
      </div>

      {/* Right Custom Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 60, justifyContent: 'flex-end' }}>
        {rightActions}
      </div>
    </div>
  )
}
