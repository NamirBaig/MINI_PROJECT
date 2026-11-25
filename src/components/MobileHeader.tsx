import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, LogOut, Menu } from 'lucide-react'
import { playClickSound } from '../utils/audioFeedback'
import { useAuth } from '../hooks/useAuth'
import DivyangjanLifelineModal from './DivyangjanLifelineModal'
import { getActiveLifelineEvents, subscribeToLifelineEvents } from '../services/divyangjanService'

interface MobileHeaderProps {
  user: any
  onSignOut?: () => void
}

export default function MobileHeader({ user, onSignOut }: MobileHeaderProps) {
  const { currentRole } = useAuth()
  const [lifelineOpen, setLifelineOpen] = useState(false)
  const [activeLifelineCount, setActiveLifelineCount] = useState<number>(() => getActiveLifelineEvents().length)
  const isAuthority = currentRole !== 'citizen'

  useEffect(() => {
    setActiveLifelineCount(getActiveLifelineEvents().length)
    const unsub = subscribeToLifelineEvents(() => {
      setActiveLifelineCount(getActiveLifelineEvents().length)
    })
    return () => unsub()
  }, [])

  const displayName = user?.user_metadata?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Resident'
  const userInitial = (displayName?.[0] || 'U').toUpperCase()
  const roleTitle = isAuthority ? 'CMD' : 'CIT'

  return (
    <header
      className="mobile-header"
      style={{
        position: 'sticky',
        top: 0,
        left: 0,
        right: 0,
        width: '100%',
        maxWidth: '100vw',
        height: '48px',
        zIndex: 85,
        background: 'rgba(255, 255, 255, 0.86)',
        backdropFilter: 'blur(25px) saturate(180%)',
        WebkitBackdropFilter: 'blur(25px) saturate(180%)',
        borderBottom: '0.5px solid rgba(60, 60, 67, 0.15)',
        padding: '0 10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* Left: Compact Menu Trigger + Brand Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            playClickSound()
            window.dispatchEvent(new CustomEvent('toggle-sidebar'))
          }}
          aria-label="Open Navigation Drawer"
          style={{
            background: 'rgba(120, 120, 128, 0.08)',
            border: 'none',
            borderRadius: 7,
            width: 28,
            height: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#000000',
            flexShrink: 0,
            padding: 0,
          }}
        >
          <Menu size={16} color="#34C759" />
        </motion.button>

        <Link
          to="/dashboard"
          onClick={() => playClickSound()}
          style={{
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            minWidth: 0,
          }}
        >
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 6,
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 5px rgba(5, 150, 105, 0.25)',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={15} color="#FFFFFF" strokeWidth={2.5} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 800,
                letterSpacing: -0.3,
                color: '#0F172A',
                whiteSpace: 'nowrap',
              }}
            >
              SafeGround
            </span>
            <span
              className="brand-subtitle"
              style={{
                fontSize: 8,
                color: '#059669',
                fontWeight: 700,
                letterSpacing: 0.4,
              }}
            >
              BENGALURU
            </span>
          </div>
        </Link>
      </div>

      {/* Right Controls: Lifeline + User Identity + Sign Out */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
        {/* Divyangjan Inclusive Lifeline Squircle Button */}
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            playClickSound()
            setLifelineOpen(true)
          }}
          title="Divyangjan Inclusive Lifeline"
          aria-label="Divyangjan Lifeline"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 28,
            height: 28,
            borderRadius: 7,
            background: activeLifelineCount > 0 ? '#FEF2F2' : '#ECFDF5',
            border: activeLifelineCount > 0 ? '1px solid #FECACA' : '1px solid #A7F3D0',
            color: activeLifelineCount > 0 ? '#DC2626' : '#047857',
            cursor: 'pointer',
            position: 'relative',
            flexShrink: 0,
            padding: 0,
          }}
        >
          <span style={{ fontSize: 13, lineHeight: 1 }}>♿</span>
          {activeLifelineCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: 2,
                right: 2,
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#DC2626',
                border: '1px solid #FFFFFF',
                boxShadow: '0 0 4px #DC2626',
              }}
            />
          )}
        </motion.button>

        {/* User Identity / Role Pill */}
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                background: isAuthority ? '#F0F9FF' : '#F8FAFC',
                border: isAuthority ? '0.5px solid #BAE6FD' : '0.5px solid #E2E8F0',
                padding: '2px 5px 2px 2px',
                borderRadius: 14,
                fontSize: 10.5,
                color: isAuthority ? '#0369A1' : '#334155',
                fontWeight: 700,
                maxWidth: 105,
                flexShrink: 0,
              }}
            >
              {/* Circular Avatar Initial */}
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: isAuthority
                    ? 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)'
                    : 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10.5,
                  fontWeight: 800,
                  flexShrink: 0,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                }}
              >
                {userInitial}
              </div>

              {/* Truncated Name (hidden on ultra-narrow < 350px via CSS class) */}
              <span
                className="mobile-header-username"
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: 48,
                  lineHeight: 1.2,
                }}
              >
                {displayName}
              </span>

              {/* Role badge */}
              <span
                style={{
                  fontSize: 8,
                  fontWeight: 800,
                  color: isAuthority ? '#0284C7' : '#059669',
                  background: '#FFFFFF',
                  padding: '1px 3px',
                  borderRadius: 3,
                  border: isAuthority ? '0.5px solid #BAE6FD' : '0.5px solid #A7F3D0',
                  lineHeight: 1,
                  flexShrink: 0,
                }}
              >
                {roleTitle}
              </span>
            </div>

            {/* Compact Sign Out Button */}
            {onSignOut && (
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  playClickSound()
                  onSignOut()
                }}
                title="Sign Out"
                aria-label="Sign Out"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  background: '#FFF1F2',
                  border: '0.5px solid #FECDD3',
                  color: '#E11D48',
                  cursor: 'pointer',
                  flexShrink: 0,
                  padding: 0,
                }}
              >
                <LogOut size={12} strokeWidth={2.2} />
              </motion.button>
            )}
          </div>
        ) : (
          <Link
            to="/auth"
            onClick={() => playClickSound()}
            style={{
              textDecoration: 'none',
              padding: '4px 9px',
              borderRadius: 7,
              background: '#059669',
              color: '#FFFFFF',
              fontSize: 11,
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            Sign In
          </Link>
        )}
      </div>

      {/* Divyangjan Inclusive Suite Modal */}
      <DivyangjanLifelineModal
        isOpen={lifelineOpen}
        onClose={() => setLifelineOpen(false)}
      />
    </header>
  )
}
