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
  const roleTitle = isAuthority ? 'CMD' : 'CITIZEN'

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
        background: 'rgba(255, 255, 255, 0.82)',
        backdropFilter: 'blur(25px) saturate(180%)',
        WebkitBackdropFilter: 'blur(25px) saturate(180%)',
        borderBottom: '0.5px solid rgba(60, 60, 67, 0.14)',
        padding: '0 14px',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* Left: Menu Trigger + Brand Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
            borderRadius: 8,
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#000000',
            flexShrink: 0,
          }}
        >
          <Menu size={17} color="#34C759" />
        </motion.button>

        <Link
          to="/dashboard"
          onClick={() => playClickSound()}
          style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 7 }}
        >
          <div style={{
            width: 28,
            height: 28,
            borderRadius: 7,
            background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(5, 150, 105, 0.25)',
            flexShrink: 0,
          }}>
            <ShieldCheck size={16} color="#FFFFFF" strokeWidth={2.5} />
          </div>
          <div>
            <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: -0.2, color: '#0F172A', lineHeight: 1.1, display: 'block' }}>
              SAFEGROUND
            </span>
            <span className="brand-subtitle" style={{ fontSize: 9, color: '#059669', fontWeight: 700, letterSpacing: 0.5 }}>
              BENGALURU
            </span>
          </div>
        </Link>
      </div>

      {/* Right Controls: Lifeline + User Identity + Sign Out */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {/* Divyangjan Lifeline Button */}
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            playClickSound()
            setLifelineOpen(true)
          }}
          title="Divyangjan Inclusive Lifeline"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '5px 9px',
            borderRadius: 20,
            background: activeLifelineCount > 0 ? '#FEF2F2' : '#ECFDF5',
            border: activeLifelineCount > 0 ? '1px solid #FECACA' : '1px solid #A7F3D0',
            color: activeLifelineCount > 0 ? '#DC2626' : '#047857',
            fontSize: 11,
            fontWeight: 800,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ fontSize: 12 }}>♿</span>
          <span className="lifeline-text">Lifeline</span>
          {activeLifelineCount > 0 && (
            <span style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#DC2626',
              display: 'inline-block',
            }} />
          )}
        </motion.button>

        {/* User Identity / Role pill */}
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: isAuthority ? '#E0F2FE' : '#F1F5F9',
                border: isAuthority ? '1px solid #BAE6FD' : '1px solid #E2E8F0',
                padding: '4px 8px',
                borderRadius: 8,
                fontSize: 10.5,
                color: isAuthority ? '#0369A1' : '#334155',
                fontWeight: 700,
                maxWidth: 90,
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayName}
              </span>
              <span style={{
                fontSize: 8.5,
                fontWeight: 800,
                color: isAuthority ? '#0284C7' : '#059669',
                background: '#FFFFFF',
                padding: '1px 3px',
                borderRadius: 4,
              }}>
                {roleTitle}
              </span>
            </div>

            {onSignOut && (
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  playClickSound()
                  onSignOut()
                }}
                title="Sign Out"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background: '#FFF1F2',
                  border: '1px solid #FECDD3',
                  color: '#E11D48',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <LogOut size={13} />
              </motion.button>
            )}
          </div>
        ) : (
          <Link
            to="/auth"
            onClick={() => playClickSound()}
            style={{
              textDecoration: 'none',
              padding: '5px 10px',
              borderRadius: 8,
              background: '#059669',
              color: '#FFFFFF',
              fontSize: 11,
              fontWeight: 800,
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
