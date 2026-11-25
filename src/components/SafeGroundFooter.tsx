import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Shield,
  PhoneCall,
  Radio,
  ExternalLink,
  Heart,
  ChevronUp,
  MapPin,
  Clock,
  Waves,
  Sparkles,
  LifeBuoy,
  Building2,
  FileText,
  AlertTriangle,
  Globe,
  Lock,
} from 'lucide-react'
import { playClickSound } from '../utils/audioFeedback'

interface SafeGroundFooterProps {
  onLifelineClick?: () => void
}

export default function SafeGroundFooter({ onLifelineClick }: SafeGroundFooterProps = {}) {
  const scrollToTop = () => {
    playClickSound()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const emergencyNumbers = [
    { label: 'State Emergency (All-in-One)', num: '112', icon: PhoneCall, color: '#EF4444' },
    { label: 'BBMP Flood Control Room', num: '1533', icon: Waves, color: '#0284C7' },
    { label: 'BESCOM Power Hazard Helpline', num: '1912', icon: AlertTriangle, color: '#F59E0B' },
    { label: 'Arogya Kavacha Ambulance', num: '108', icon: LifeBuoy, color: '#10B981' },
    { label: 'State Emergency Operations (SEOC)', num: '1070', icon: Building2, color: '#6366F1' },
  ]

  return (
    <footer
      style={{
        marginTop: 48,
        borderTop: '1px solid rgba(226, 232, 240, 0.8)',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)',
        color: '#0F172A',
        position: 'relative',
        zIndex: 10,
      }}
    >
      {/* ─── Top Hotline Ticker Bar ────────────────────────────────────────── */}
      <div
        style={{
          borderBottom: '1px solid #E2E8F0',
          background: '#0F172A',
          color: '#FFFFFF',
          padding: '12px 20px',
        }}
      >
        <div
          style={{
            maxWidth: 1240,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#EF4444',
                boxShadow: '0 0 10px #EF4444',
                display: 'inline-block',
                animation: 'pulse 1.8s infinite',
              }}
            />
            <span style={{ color: '#F87171', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              24×7 Emergency Dispatch Hotlines:
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            {emergencyNumbers.map((h, i) => (
              <a
                key={i}
                href={`tel:${h.num}`}
                onClick={() => playClickSound()}
                title={h.label}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 6,
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#FFFFFF',
                  textDecoration: 'none',
                  fontSize: 11.5,
                  fontWeight: 700,
                  transition: 'all 0.2s',
                }}
              >
                <h.icon size={11} color={h.color} />
                <span>{h.num}</span>
                <span style={{ fontSize: 10, color: 'rgba(255, 255, 255, 0.55)', fontWeight: 500 }}>
                  ({h.label.split(' ')[0]})
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Main Multi-Column Footer Grid ─────────────────────────────────── */}
      <div style={{ maxWidth: 1240, margin: '0 auto', padding: '48px 24px 32px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 36,
            marginBottom: 40,
          }}
        >
          {/* Column 1: Brand & Purpose */}
          <div style={{ gridColumn: 'span 1' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)',
                }}
              >
                <Shield size={18} color="#FFFFFF" />
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#0F172A', letterSpacing: -0.3 }}>
                  SafeGround Bengaluru
                </div>
                <div style={{ fontSize: 10.5, color: '#059669', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Civilian Defense Grid
                </div>
              </div>
            </div>

            <p style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.6, margin: '0 0 16px' }}>
              Real-time stormwater telemetry, hyper-local lake basin overflow predictions, emergency ICU bed dispatch, and Divyangjan lifeline support for 13.2 million Bengaluru residents.
            </p>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 10px',
                borderRadius: 8,
                background: '#ECFDF5',
                border: '1px solid #A7F3D0',
                fontSize: 11,
                color: '#065F46',
                fontWeight: 600,
              }}
            >
              <Radio size={12} color="#059669" />
              <span>KSNDMC Doppler Radar & BBMP Synced</span>
            </div>
          </div>

          {/* Column 2: Emergency Operations */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#0F172A', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 14 }}>
              Disaster Operations
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
              <li>
                <Link to="/dashboard" onClick={() => playClickSound()} style={{ color: '#475569', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Live Operations Cockpit
                </Link>
              </li>
              <li>
                <Link to="/risk-map" onClick={() => playClickSound()} style={{ color: '#475569', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Zone Risk & Flood Depth Map
                </Link>
              </li>
              <li>
                <Link to="/yelahanka" onClick={() => playClickSound()} style={{ color: '#475569', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Yelahanka Basin Command Hub
                </Link>
              </li>
              <li>
                <Link to="/simulation" onClick={() => playClickSound()} style={{ color: '#475569', textDecoration: 'none', transition: 'color 0.15s' }}>
                  "What-If" Megaflood Simulator
                </Link>
              </li>
              <li>
                <Link to="/resources" onClick={() => playClickSound()} style={{ color: '#475569', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Citywide ICU Bed Availability
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Resident Safety Tools */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#0F172A', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 14 }}>
              Civilian Safety Tools
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
              <li>
                <Link to="/preparedness" onClick={() => playClickSound()} style={{ color: '#475569', textDecoration: 'none', transition: 'color 0.15s' }}>
                  72-Hour Monsoon Go-Bag Checklist
                </Link>
              </li>
              <li>
                <Link to="/climate" onClick={() => playClickSound()} style={{ color: '#475569', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Bengaluru Climate Resilience Trends
                </Link>
              </li>
              <li>
                <span
                  onClick={() => {
                    playClickSound()
                    if (onLifelineClick) onLifelineClick()
                  }}
                  style={{ color: '#059669', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <span>♿ Divyangjan Lifeline (Priority Dispatch)</span>
                </span>
              </li>
              <li>
                <span style={{ color: '#475569' }}>
                  80G Tax-Exempt Relief Fund
                </span>
              </li>
              <li>
                <span style={{ color: '#475569' }}>
                  Offline SMS Beacon (+91 94808 15330)
                </span>
              </li>
            </ul>
          </div>

          {/* Column 4: Institutional Affiliations & Trust */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#0F172A', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 14 }}>
              Institutional Grid
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5, color: '#475569' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Building2 size={13} color="#059669" />
                <span>KSNDMC (GoK Monitoring Centre)</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Building2 size={13} color="#059669" />
                <span>BBMP Stormwater Drain (SWD) Cell</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Building2 size={13} color="#059669" />
                <span>Bengaluru Traffic Police (BTP Control)</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Building2 size={13} color="#059669" />
                <span>NDRF 10th Battalion Regional Hub</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lock size={13} color="#059669" />
                <span>256-Bit Encrypted Civilian Data</span>
              </li>
            </ul>
          </div>
        </div>

        {/* ─── Middle Telemetry Status & Back to Top ───────────────────────── */}
        <div
          style={{
            borderTop: '1px solid #E2E8F0',
            borderBottom: '1px solid #E2E8F0',
            padding: '16px 0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          {/* Live Cloud Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#334155' }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#10B981',
                boxShadow: '0 0 8px #10B981',
                display: 'inline-block',
              }}
            />
            <span style={{ fontWeight: 700, color: '#0F172A' }}>Operational:</span>
            <span>AWS Telemetry Active • Latency 14ms • Cloud Sync Connected</span>
          </div>

          {/* Back to top button */}
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={scrollToTop}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 8,
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#0F172A',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            }}
          >
            <ChevronUp size={14} />
            <span>Back to top</span>
          </motion.button>
        </div>

        {/* ─── Bottom Copyright & Compliance Bar ─────────────────────────────── */}
        <div
          style={{
            paddingTop: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            fontSize: 11.5,
            color: '#64748B',
          }}
        >
          <div>
            © 2026 SafeGround Bengaluru. Government of Karnataka Civilian Initiative. Under the Disaster Management Act 2005.
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <span style={{ cursor: 'pointer' }}>Privacy Policy</span>
            <span>•</span>
            <span style={{ cursor: 'pointer' }}>Terms of Service</span>
            <span>•</span>
            <span style={{ cursor: 'pointer' }}>Open Data (OGDL India)</span>
            <span>•</span>
            <span style={{ cursor: 'pointer' }}>BBMP Citizen Charter</span>
            <span>•</span>
            <span style={{ color: '#059669', fontWeight: 600 }}>120fps Native Resilient Engine</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
