import React, { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { useWeather } from './hooks/useWeather'
import { ToastProvider, useToast } from './context/ToastContext'
import Navbar from './components/Navbar'
import MacOSDock from './components/MacOSDock'
import MobileDock from './components/MobileDock'
import MobileHeader from './components/MobileHeader'
import MacOSMenuBar from './components/MacOSMenuBar'
import FloatingReliefWidget from './components/FloatingReliefWidget'
import { initSupabaseRequestsSync } from './services/requestService'
import { initSupabaseReliefSync } from './services/incidentAndReliefService'

// High-Performance Route-Level Code Splitting via React.lazy
const Landing = lazy(() => import('./pages/Landing'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const RiskMap = lazy(() => import('./pages/RiskMap'))
const Climate = lazy(() => import('./pages/Climate'))
const Preparedness = lazy(() => import('./pages/Preparedness'))
const Resources = lazy(() => import('./pages/Resources'))
const YelahankaHub = lazy(() => import('./pages/YelahankaHub'))
const Auth = lazy(() => import('./pages/Auth'))

// Eagerly pre-warm page chunks for 0ms instantaneous opening across all tabs
const preloadAllPages = () => {
  try {
    import('./pages/Dashboard')
    import('./pages/YelahankaHub')
    import('./pages/RiskMap')
    import('./pages/Climate')
    import('./pages/Preparedness')
    import('./pages/Resources')
  } catch (e) {}
}

if (typeof window !== 'undefined') {
  if ('requestIdleCallback' in window) {
    ;(window as any).requestIdleCallback(preloadAllPages)
  } else {
    setTimeout(preloadAllPages, 100)
  }
}

// One-time automatic clean-slate purge: resets all user accounts, records, and monotonic counters for a fresh start
if (typeof window !== 'undefined') {
  try {
    const PURGE_KEY = 'safeground_fresh_start_v1'
    if (!localStorage.getItem(PURGE_KEY)) {
      // Clear all active sessions & saved users
      localStorage.removeItem('safeground_user')
      localStorage.removeItem('safeground_guest_user')
      localStorage.removeItem('safeground_primary_personal_user')
      localStorage.removeItem('safeground_users_db')
      localStorage.removeItem('safeground_saved_users')
      localStorage.removeItem('safeground_known_requester_emails')
      localStorage.removeItem('safeground_remembered_role')
      // Clear all emergency and relief records
      localStorage.removeItem('safeground_requests_db')
      localStorage.removeItem('safeground_damage_reports')
      localStorage.removeItem('safeground_official_advisories')
      localStorage.removeItem('safeground_donations_db')
      localStorage.removeItem('safeground_tasks')
      // Reset monotonic counters to 0 so next is 0001
      localStorage.removeItem('safeground_seq_request')
      localStorage.removeItem('safeground_seq_donation')
      localStorage.removeItem('safeground_seq_tax_token')
      localStorage.removeItem('safeground_seq_damage_report')
      localStorage.removeItem('safeground_seq_advisory')
      localStorage.setItem(PURGE_KEY, 'true')
    }
  } catch (e) {
    console.error('Storage purge check failed:', e)
  }

  // Initialize live Supabase Realtime synchronization across all devices
  try {
    initSupabaseRequestsSync()
    initSupabaseReliefSync()
  } catch (e) {
    console.warn('Realtime cloud sync init warning:', e)
  }
}

const pageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.12, ease: 'easeOut' } },
  exit: { opacity: 0, transition: { duration: 0.04 } },
}

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, signOut } = useAuth()
  const weather = useWeather()
  const navigate = useNavigate()
  const toast = useToast()

  if (loading) return <LoadingScreen />

  if (!user) {
    return <Navigate to="/auth" replace />
  }

  const handleSignOut = async () => {
    await signOut()
    toast.info('Signed Out', 'You have been safely signed out.')
    navigate('/auth', { replace: true })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg)' }}>
      <MobileHeader user={user} onSignOut={handleSignOut} />
      <MacOSMenuBar user={user} onSignOut={handleSignOut} weather={weather} />
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <Navbar user={user} onSignOut={handleSignOut} weather={weather} />
        {/* Computer View: Authentic macOS magnifying dock */}
        <MacOSDock />
        {/* Mobile View: Authentic iPhone Instagram-style floating glass slider dock */}
        <MobileDock />
        <main className="app-main-content">
          <AnimatePresence initial={false}>
            {children}
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

function AnimatedPage({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="page-container"
    >
      {children}
    </motion.div>
  )
}

function LoadingScreen() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg)',
    }}>
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        style={{
          width: 44,
          height: 44,
          borderRadius: '50%',
          border: '3px solid rgba(16, 185, 129, 0.15)',
          borderTopColor: 'var(--pri)',
        }}
      />
    </div>
  )
}

function AppRoutes() {
  const { user, loading } = useAuth()
  const weather = useWeather()

  if (loading) return <LoadingScreen />

  return (
    <Suspense fallback={<LoadingScreen />}>
      <AnimatePresence initial={false}>
        <Routes>
          {/* Public landing */}
          <Route
            path="/"
            element={
              <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                <Landing weatherData={weather} />
              </motion.div>
            }
          />

          {/* Auth page */}
          <Route
            path="/auth"
            element={
              user ? <Navigate to="/dashboard" replace /> : (
                <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
                  <Auth />
                </motion.div>
              )
            }
          />

          {/* Protected routes */}
          <Route path="/dashboard" element={
            <ProtectedLayout>
              <AnimatedPage key="dashboard"><Dashboard weatherData={weather} /></AnimatedPage>
            </ProtectedLayout>
          } />
          <Route path="/yelahanka" element={
            <ProtectedLayout>
              <AnimatedPage key="yelahanka"><YelahankaHub /></AnimatedPage>
            </ProtectedLayout>
          } />
          <Route path="/risk-map" element={
            <ProtectedLayout>
              <AnimatedPage key="risk-map"><RiskMap weatherData={weather} /></AnimatedPage>
            </ProtectedLayout>
          } />
          <Route path="/climate" element={
            <ProtectedLayout>
              <AnimatedPage key="climate"><Climate /></AnimatedPage>
            </ProtectedLayout>
          } />
          <Route path="/preparedness" element={
            <ProtectedLayout>
              <AnimatedPage key="preparedness"><Preparedness weatherData={weather} /></AnimatedPage>
            </ProtectedLayout>
          } />
          <Route path="/resources" element={
            <ProtectedLayout>
              <AnimatedPage key="resources"><Resources /></AnimatedPage>
            </ProtectedLayout>
          } />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <FloatingReliefWidget />
      </AnimatePresence>
    </Suspense>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ToastProvider>
  )
}
