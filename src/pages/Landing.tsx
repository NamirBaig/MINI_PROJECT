import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useInView } from 'framer-motion'
import {
  Shield, ArrowRight, Droplets, Map, Radio, Activity, ChevronRight,
  BookOpen, Sparkles, Building2, Users, CheckSquare,
  LogOut, UserPlus, TrendingUp
} from 'lucide-react'
import type { WeatherData } from '../hooks/useWeather'
import { HISTORICAL_DISASTERS, BENGALURU_STATS } from '../data/bengaluru'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../context/ToastContext'
import { playClickSound } from '../utils/audioFeedback'
import AnimatedWeatherBadge, { AnimatedWeatherIcon, AnimatedWeatherBoxCanvas } from '../components/AnimatedWeatherBadge'
import DivyangjanLifelineModal from '../components/DivyangjanLifelineModal'
import DynamicLandingNavbar from '../components/DynamicLandingNavbar'
import { MagnetButton } from '../components/reactbits'
import SafeGroundFooter from '../components/SafeGroundFooter'

interface LandingProps {
  weatherData: WeatherData
}

function AnimatedCounter({ target, suffix = '', duration = 1400, isFloat = false }: { target: number; suffix?: string; duration?: number; isFloat?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })

  useEffect(() => {
    if (!inView || !ref.current) return
    let startTime: number | null = null
    let animationFrameId: number

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp
      const elapsed = timestamp - startTime
      const progress = Math.min(elapsed / duration, 1)
      const easeProgress = 1 - Math.pow(1 - progress, 3)
      const currentVal = target * easeProgress

      if (ref.current) {
        ref.current.textContent = (isFloat ? currentVal.toFixed(1) : Math.floor(currentVal).toLocaleString()) + suffix
      }

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step)
      }
    }

    animationFrameId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(animationFrameId)
  }, [inView, target, suffix, duration, isFloat])

  return <span ref={ref}>{isFloat ? target.toFixed(1) : target.toLocaleString()}{suffix}</span>
}

export default function Landing({ weatherData }: LandingProps) {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const toast = useToast()
  const [lifelineOpen, setLifelineOpen] = useState(false)
  const headlineWords = ['Prepare', 'before', 'the', 'crisis.']

  const floodColor = weatherData.floodRiskToday > 60 ? '#DC2626' : weatherData.floodRiskToday > 35 ? '#D97706' : '#059669'

  const handleGatedNav = (path: string, featureTitle: string) => {
    playClickSound()
    if (!user) {
      toast.info('Login Required', `Please log in to access ${featureTitle || 'SafeGround'}.`)
      navigate(`/auth?redirect=${encodeURIComponent(path)}`)
    } else {
      navigate(path)
    }
  }

  const handleSignOut = async () => {
    playClickSound()
    await signOut()
    toast.info('Signed Out', 'You have been safely signed out.')
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--tx)', position: 'relative', overflowX: 'hidden' }} className="bg-grid-pattern">
      {/* ─── Apple Dynamic Island Top Navigation ───────────────────────── */}
      <DynamicLandingNavbar
        weatherData={weatherData}
        user={user}
        onSignOut={handleSignOut}
        onOpenLifeline={() => setLifelineOpen(true)}
        onGatedNav={handleGatedNav}
      />

      {/* ─── Hero Section ───────────────────────────────────────────────── */}
      <section style={{ maxWidth: 1240, margin: '50px auto 80px', padding: '0 24px', position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', maxWidth: 860, margin: '0 auto 60px' }}>
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="status-pill"
            style={{ marginBottom: 20 }}
          >
            <span className="live-dot" />
            <span>Bengaluru Flood Preparedness & Safe Routing</span>
          </motion.div>

          {/* Headline */}
          <h1 style={{
            fontSize: 'clamp(40px, 7vw, 76px)',
            fontWeight: 800,
            lineHeight: 1.06,
            letterSpacing: '-0.035em',
            margin: '0 0 20px',
            color: '#0F172A',
          }}>
            {headlineWords.map((word, i) => (
              <motion.span
                key={word}
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 * i, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  display: 'inline-block',
                  marginRight: '0.22em',
                  color: i === 3 ? '#059669' : '#0F172A',
                }}
              >
                {word}
              </motion.span>
            ))}
          </h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.45 }}
            style={{
              fontSize: 'clamp(16px, 2vw, 20px)',
              lineHeight: 1.6,
              color: '#475569',
              maxWidth: 720,
              margin: '0 auto 36px',
              fontWeight: 400,
            }}
          >
            Real-time urban flood intelligence, live lake overflow tracking, and in-app turn-by-turn navigation that routes you around submerged choke points.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.45 }}
            style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}
          >
            <MagnetButton
              className="btn-shiny"
              onClick={() => handleGatedNav('/risk-map', 'Safe Route Navigation')}
              style={{ gap: 8 }}
            >
              <Map size={17} /> Plan Flood-Safe Route <ArrowRight size={15} />
            </MagnetButton>

            <MagnetButton
              className="btn-glass"
              onClick={() => handleGatedNav('/dashboard', 'Live Dashboard')}
              style={{ gap: 8 }}
            >
              <Activity size={17} color="#059669" /> Live Dashboard
            </MagnetButton>

            <MagnetButton
              className="btn-glass"
              onClick={() => handleGatedNav('/preparedness', 'Family Preparedness Plan')}
              style={{ gap: 8 }}
            >
              <CheckSquare size={17} color="#059669" /> Preparedness Checklist
            </MagnetButton>
          </motion.div>

          {/* ─── ♿ Divyangjan Inclusive Lifeline Banner ───────────────── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.45 }}
            style={{
              marginTop: 36,
              background: '#FFFFFF',
              border: '1.5px solid #FECDD3',
              borderRadius: 18,
              padding: '22px 26px',
              boxShadow: '0 8px 30px -4px rgba(220, 38, 38, 0.08), 0 2px 6px -1px rgba(220, 38, 38, 0.04)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
              flexWrap: 'wrap',
              textAlign: 'left',
            }}
          >
            <div style={{ flex: '1 1 480px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                <span style={{
                  background: '#FEE2E2',
                  color: '#DC2626',
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 6,
                  letterSpacing: '0.02em',
                }}>
                  ACCESSIBILITY & INCLUSION
                </span>
                <span style={{ color: '#64748B', fontSize: 12, fontWeight: 500 }}>
                  RPwD Act 2016 Compliant
                </span>
              </div>
              <h2 style={{
                fontSize: '20px',
                fontWeight: 700,
                color: '#991B1B',
                margin: '0 0 6px',
                letterSpacing: '-0.01em',
              }}>
                ♿ Accessible Rescue & Sensory Guidance Suite
              </h2>
              <p style={{
                fontSize: 14,
                lineHeight: 1.5,
                color: '#475569',
                margin: 0,
              }}>
                Tailored emergency tools for visually impaired, hearing-impaired, and locomotor-disabled citizens: <b>spoken audio navigation</b>, <b>high-contrast strobe signals</b>, and <b>wheelchair-accessible safe havens</b>.
              </p>
            </div>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                playClickSound()
                setLifelineOpen(true)
              }}
              style={{
                background: '#DC2626',
                border: 'none',
                borderRadius: 10,
                padding: '12px 22px',
                color: '#FFFFFF',
                fontWeight: 600,
                fontSize: 14,
                cursor: 'pointer',
                boxShadow: '0 2px 10px rgba(220, 38, 38, 0.25)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: 16 }}>♿</span>
              <span>Open Lifeline Suite</span>
              <ArrowRight size={15} />
            </motion.button>
          </motion.div>
        </div>

        {/* ─── Hero Live Telemetry Bento Grid ──────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 20,
            marginTop: 40,
          }}
        >
          {/* Card 1: Live Sensor Cockpit */}
          <div className="bento-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#059669', letterSpacing: '0.04em' }}>
                  BENGALURU LIVE WEATHER
                </div>
                <div style={{ fontSize: 13, color: '#64748B', marginTop: 2 }}>
                  Open-Meteo Gateway Feed
                </div>
              </div>
              <span className="live-dot" />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18 }}>
              <div style={{
                position: 'relative',
                overflow: 'hidden',
                width: 54,
                height: 54,
                borderRadius: 12,
                background: '#F1F5F9',
                border: '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <AnimatedWeatherBoxCanvas condition={weatherData.condition} />
                <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AnimatedWeatherIcon condition={weatherData.condition} size={30} />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontSize: 38, fontWeight: 800, color: '#0F172A', lineHeight: 1 }}>
                    {weatherData.currentTemp}°C
                  </span>
                  <span style={{ fontSize: 14, color: '#059669', fontWeight: 600 }}>
                    {weatherData.condition}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                  Feels like {weatherData.feelsLike}°C
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 18 }}>
              <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Droplets size={13} color="#059669" /> 24h Rainfall
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>
                  {weatherData.rainfall24h} mm
                </div>
              </div>
              <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <TrendingUp size={13} color="#0284C7" /> Soil Saturation
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>
                  {weatherData.humidity}%
                </div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                <span style={{ color: '#64748B' }}>City Flood Risk Index</span>
                <span style={{ color: floodColor, fontWeight: 600 }}>{weatherData.floodRiskToday}% Risk</span>
              </div>
              <div style={{ height: 6, background: '#E2E8F0', borderRadius: 3, overflow: 'hidden' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${weatherData.floodRiskToday}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  style={{ height: '100%', background: floodColor }}
                />
              </div>
            </div>
          </div>

          {/* Card 2: Yelahanka Oct 2024 Case Study */}
          <div className="bento-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#D97706', letterSpacing: '0.04em' }}>
                  YELAHANKA REPLAY
                </div>
                <div style={{ fontSize: 13, color: '#64748B', marginTop: 2 }}>
                  Kendriya Vihar & Amanikere Case Study
                </div>
              </div>
              <span style={{ fontSize: 11, background: '#FEF3C7', color: '#B45309', padding: '2px 8px', borderRadius: 6, fontWeight: 600 }}>
                157.5mm Peak
              </span>
            </div>

            <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0', marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
                <span style={{ color: '#475569' }}>Submergence Depth:</span>
                <b style={{ color: '#DC2626' }}>1.8 Meters (6.0 ft)</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
                <span style={{ color: '#475569' }}>Amanikere Discharge:</span>
                <b style={{ color: '#D97706' }}>3,240 vs 900 cusecs cap</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: '#475569' }}>Rescue Deployment:</span>
                <b style={{ color: '#059669' }}>24 Motorized Crafts</b>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleGatedNav('/yelahanka', 'Yelahanka Flood Telemetry')}
              style={{
                width: '100%',
                background: '#FEF3C7',
                border: '1px solid #FDE68A',
                color: '#92400E',
                padding: '9px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              Inspect Yelahanka Live Hub <ChevronRight size={14} />
            </motion.button>
          </div>

          {/* Card 3: IISc Academic Calibration */}
          <div className="bento-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#0284C7', letterSpacing: '0.04em' }}>
                  IISC TECHNICAL REPORT 123
                </div>
                <div style={{ fontSize: 13, color: '#64748B', marginTop: 2 }}>
                  Empirical Hydrology Calibration
                </div>
              </div>
              <BookOpen size={18} color="#0284C7" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: 11, color: '#64748B' }}>Paved Concrete Growth</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#059669', marginTop: 3 }}>+1,005%</div>
              </div>
              <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: 11, color: '#64748B' }}>Runoff Coefficient</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#D97706', marginTop: 3 }}>0.85</div>
              </div>
            </div>

            <p style={{ fontSize: 12, color: '#64748B', lineHeight: 1.5, margin: 0 }}>
              85% of total rainfall converts directly into surface runoff due to vegetative loss from 68% down to 3.8% across Bengaluru.
            </p>
          </div>
        </motion.div>
      </section>

      {/* ─── Metric Counters ─────────────────────────────────── */}
      <section style={{ borderTop: '1px solid #E2E8F0', borderBottom: '1px solid #E2E8F0', background: '#FFFFFF', padding: '44px 24px' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 28 }}>
          {[
            { icon: <Building2 size={22} color="#DC2626" />, target: BENGALURU_STATS.lakes, label: 'Lakes Monitored in Basin', suffix: ' Lakes' },
            { icon: <Users size={22} color="#059669" />, target: 13.2, label: 'Protected Bengaluru Population', suffix: 'M Residents', isFloat: true },
            { icon: <Droplets size={22} color="#0284C7" />, target: 131, label: 'Peak 2022 Megaflood Rainfall', suffix: ' mm/24h' },
            { icon: <TrendingUp size={22} color="#D97706" />, target: 920, label: 'Average Elevation MSL', suffix: ' Meters MSL' },
          ].map(({ icon, target, label, suffix, isFloat }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{
                width: 46,
                height: 46,
                borderRadius: 10,
                background: '#F1F5F9',
                border: '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                {icon}
              </div>
              <div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', lineHeight: 1 }}>
                  <AnimatedCounter target={target} suffix={suffix} isFloat={isFloat} />
                </div>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>{label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Feature Modules Grid ─────────────────────────── */}
      <section className="section-optimized" style={{ maxWidth: 1240, margin: '70px auto', padding: '0 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 44 }}>
          <div className="status-pill" style={{ marginBottom: 12 }}>
            <Sparkles size={13} />
            <span>Platform Tools</span>
          </div>
          <h2 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            Civic Disaster Preparedness & Routing
          </h2>
          <p style={{ color: '#64748B', fontSize: 15, marginTop: 8 }}>
            Designed for citizens, emergency volunteers, and municipal teams across Bengaluru
          </p>
        </div>

        <div className="platform-tools-grid">
          {/* Bento 1: Safe Route Navigation (Wide) */}
          <div className="bento-card platform-tool-card-wide" style={{ padding: 'clamp(18px, 3.5vw, 24px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                <div className="status-pill" style={{ background: '#ECFDF5', borderColor: '#A7F3D0' }}>
                  <Map size={12} />
                  <span>IN-APP NAVIGATION</span>
                </div>
                <span style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>Multi-Stop • Voice Guided</span>
              </div>

              <h3 style={{ fontSize: 'clamp(18px, 3.2vw, 22px)', fontWeight: 800, color: '#0F172A', margin: '0 0 8px', lineHeight: 1.3 }}>
                Flood-Aware Turn-by-Turn Navigation
              </h3>
              <p style={{ color: '#475569', fontSize: 13.5, lineHeight: 1.6, margin: '0 0 12px' }}>
                Compute flood-free detours, avoid submerged underpasses, and navigate safely with live BBMP water telemetry and voice directions.
              </p>

              {/* Visual Micro-Badges for Quick Scannability */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: '#F1F5F9', color: '#1E293B', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  🛣️ Turn-by-Turn Safe Routing
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  ⚠️ Avoids 38 Flooded Underpasses
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  🔊 Siri Voice Prompts
                </span>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleGatedNav('/risk-map', 'Safe Route Navigation')}
              className="btn-shiny"
              style={{ padding: '9px 18px', fontSize: 13, width: 'fit-content' }}
            >
              Open Navigation Map <ArrowRight size={14} />
            </motion.button>
          </div>

          {/* Bento 2: Citizen Preparedness & Go-Bag (Narrow) */}
          <div className="bento-card platform-tool-card-narrow" style={{ padding: 'clamp(18px, 3.5vw, 24px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                <div className="status-pill" style={{ background: '#ECFDF5', borderColor: '#A7F3D0', color: '#059669' }}>
                  <CheckSquare size={12} />
                  <span>EMERGENCY CHECKLIST</span>
                </div>
                <span style={{ fontSize: 11.5, color: '#059669', fontWeight: 600 }}>Cloud Progress Saved</span>
              </div>

              <h3 style={{ fontSize: 'clamp(18px, 3.2vw, 20px)', fontWeight: 800, color: '#0F172A', margin: '0 0 8px', lineHeight: 1.3 }}>
                Family Go-Bag & Evacuation Checklist
              </h3>
              <p style={{ color: '#475569', fontSize: 13.5, lineHeight: 1.6, margin: '0 0 12px' }}>
                72-hour survival essentials customized for Bengaluru apartments, ground floor homes, and senior citizens.
              </p>

              {/* Visual Micro-Badges for Quick Scannability */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: '#F1F5F9', color: '#1E293B', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  🎒 72-Hour Survival Kit
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  💧 15L Potable Water
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  ☁️ Cloud Sync
                </span>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleGatedNav('/preparedness', 'Family Preparedness & Checklist')}
              className="btn-glass"
              style={{ width: '100%', justifyContent: 'center', padding: '9px 18px', fontSize: 13 }}
            >
              Open Checklist <ChevronRight size={14} />
            </motion.button>
          </div>
        </div>
      </section>

      {/* ─── Historical Disasters ─────────────────────────────── */}
      <section className="section-optimized" style={{ maxWidth: 1240, margin: '60px auto', padding: '0 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 28, flexWrap: 'wrap', gap: 14 }}>
          <div>
            <div className="status-pill" style={{ marginBottom: 10 }}>
              <span>HISTORICAL BENCHMARKS</span>
            </div>
            <h2 style={{ fontSize: 'clamp(22px, 3.5vw, 32px)', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              Recent Disasters in Bengaluru
            </h2>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            onClick={() => handleGatedNav('/risk-map', 'Geospatial Hazard Risk Map')}
            className="btn-glass"
            style={{ padding: '8px 16px', fontSize: 13 }}
          >
            Explore Risk Map <ArrowRight size={14} />
          </motion.button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
          {HISTORICAL_DISASTERS.slice(0, 3).map((d) => (
            <div key={d.event} className="bento-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: 26 }}>{d.type === 'Flood' ? '🌊' : d.type === 'Cloudbursts' ? '⛈️' : '🔥'}</span>
                <span style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '3px 8px',
                  borderRadius: 16,
                  background: '#FEE2E2',
                  color: '#DC2626',
                  border: '1px solid #FECACA',
                }}>
                  {d.month} {d.year}
                </span>
              </div>
              <h3 style={{ fontSize: 17, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }}>{d.event}</h3>
              <p style={{ color: '#64748B', fontSize: 13, lineHeight: 1.5, marginBottom: 18 }}>
                {d.description}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, borderTop: '1px solid #E2E8F0', paddingTop: 12 }}>
                <div>
                  <div style={{ fontSize: 11, color: '#94A3B8' }}>Casualties</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>{d.deaths}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#94A3B8' }}>Displaced</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>{d.displaced.toLocaleString()}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#94A3B8' }}>Est. Loss</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#059669' }}>₹{d.estimatedLoss} Cr</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Modern World-Class Footer ──────────────────────────────────────────────── */}
      <SafeGroundFooter onLifelineClick={() => setLifelineOpen(true)} />

      {/* ─── Divyangjan Lifeline Modal ────────────────────────────────────── */}
      <DivyangjanLifelineModal
        isOpen={lifelineOpen}
        onClose={() => setLifelineOpen(false)}
      />
    </div>
  )
}
