import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Map, Route, ShieldCheck, AlertTriangle, Navigation, MapPin,
  Crosshair, ArrowUpDown, ChevronDown, ChevronUp, CheckCircle2,
  Clock, ShieldAlert, Sparkles, Building2, Droplets, RotateCcw,
  SlidersHorizontal, Layers, Share2, Download, Compass, Plus, Trash2, Play
} from 'lucide-react'
import { BENGALURU_ZONES, BENGALURU_LAKES, FLOOD_PRONE_SPOTS } from '../data/bengaluru'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../hooks/useAuth'
import { playClickSound, playSuccessSound, playAlertSound } from '../utils/audioFeedback'
import RequirementMap from '../components/RequirementMap'
import RealBengaluruMap, { type BasemapTheme } from '../components/RealBengaluruMap'
import { useWeather, type WeatherData } from '../hooks/useWeather'
import {
  BENGALURU_HUBS,
  EMERGENCY_SHELTERS,
  calculateSafeRoute,
  type SafeRouteResult,
  type LocationHub,
  type RouteStop,
} from '../services/safeRoutingService'
import { getDeviceLiveLocation, type LiveLocationResult } from '../utils/geolocation'

interface RiskMapProps {
  weatherData?: WeatherData
}

export default function RiskMap({ weatherData }: RiskMapProps = {}) {
  const fallbackWeather = useWeather()
  const weather = weatherData || fallbackWeather
  const { currentRole } = useAuth()
  const isAuthority = currentRole !== 'citizen'
  const toast = useToast()

  // Routing State
  const [sourceHubId, setSourceHubId] = useState<string>('my-location')
  const [destHubId, setDestHubId] = useState<string>('airport-kia')
  const [stops, setStops] = useState<RouteStop[]>([])
  const [activeRouteType, setActiveRouteType] = useState<'safe' | 'normal'>('safe')
  const [customGpsCoords, setCustomGpsCoords] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null)
  const [customSourceCoords, setCustomSourceCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [customDestCoords, setCustomDestCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [selectedAltId, setSelectedAltId] = useState<string>('route-primary')
  const [clickPickMode, setClickPickMode] = useState<'source' | 'destination' | 'stop' | 'none'>('none')
  const [pickingStopId, setPickingStopId] = useState<string | null>(null)
  const [isLocatingUser, setIsLocatingUser] = useState<boolean>(false)
  const [showInstructions, setShowInstructions] = useState<boolean>(false)

  // In-App Turn-by-Turn Navigation State
  const [isNavigating, setIsNavigating] = useState<boolean>(false)
  const [currentNavStep, setCurrentNavStep] = useState<number>(0)
  const [mobileTab, setMobileTab] = useState<'planner' | 'map'>('planner')

  // Map Focus State
  const [focusCoords, setFocusCoords] = useState<{ lat: number; lng: number; zoom?: number } | null>(null)
  const [authorityMapMode, setAuthorityMapMode] = useState<'risk' | 'requirement'>('risk')

  // Initial Route State
  const [routeResult, setRouteResult] = useState<SafeRouteResult>(() =>
    calculateSafeRoute('kendriya-vihar', 'airport-kia', undefined, undefined, 'route-primary', [], 'safe')
  )

  // Auto-acquire User GPS on mount so their location appears immediately on the map
  useEffect(() => {
    let isSubscribed = true
    setIsLocatingUser(true)

    getDeviceLiveLocation()
      .then((loc: LiveLocationResult) => {
        if (!isSubscribed) return
        const coords = { lat: loc.latitude, lng: loc.longitude, accuracy: loc.accuracy }
        setCustomGpsCoords(coords)
        setSourceHubId('my-location')

        const res = calculateSafeRoute('my-location', destHubId, coords, customDestCoords || undefined, selectedAltId, stops, activeRouteType)
        setRouteResult(res)
        setIsLocatingUser(false)
        playSuccessSound()
        toast.success('Live Location Acquired', `Beacon pinned in ${loc.nearestZone} (±${Math.round(loc.accuracy)}m precision)`)
      })
      .catch((_err: any) => {
        if (!isSubscribed) return
        setIsLocatingUser(false)
        setSourceHubId('kendriya-vihar')
        const fallback = calculateSafeRoute('kendriya-vihar', destHubId, undefined, customDestCoords || undefined, selectedAltId, stops, activeRouteType)
        setRouteResult(fallback)
      })

    return () => {
      isSubscribed = false
    }
  }, [])

  // Recalculate route helper
  const updateRoute = (
    srcId: string,
    dstId: string,
    altId: string = selectedAltId,
    srcCoords?: { lat: number; lng: number },
    dstCoords?: { lat: number; lng: number },
    curStops: RouteStop[] = stops,
    routeType: 'safe' | 'normal' = activeRouteType
  ) => {
    const effectiveSrcCoords = srcId === 'my-location'
      ? (customGpsCoords ? { lat: customGpsCoords.lat, lng: customGpsCoords.lng } : undefined)
      : (srcCoords || customSourceCoords || undefined)

    const effectiveDstCoords = dstCoords || customDestCoords || undefined

    const res = calculateSafeRoute(
      srcId,
      dstId,
      effectiveSrcCoords,
      effectiveDstCoords,
      altId,
      curStops,
      routeType
    )
    setRouteResult(res)
    setSelectedAltId(altId)

    if (routeType === 'safe' && res.hasFloodHazard) {
      playAlertSound()
      toast.alert('Hazard Evaded', `Diverted around ${res.blockedHazardName} (${res.hazardWaterDepth} flood water)`)
    } else {
      playSuccessSound()
    }
  }

  // Handle manual Live GPS trigger
  const handleAcquireGps = async () => {
    setIsLocatingUser(true)
    playClickSound()
    try {
      const loc = await getDeviceLiveLocation()
      const coords = { lat: loc.latitude, lng: loc.longitude, accuracy: loc.accuracy }
      setCustomGpsCoords(coords)
      setSourceHubId('my-location')
      updateRoute('my-location', destHubId, selectedAltId, coords, undefined, stops, activeRouteType)
      setFocusCoords({ lat: loc.latitude, lng: loc.longitude, zoom: 15 })
      playSuccessSound()
      toast.success('Live GPS Locked', `${loc.nearestZone} Zone · ${coords.lat.toFixed(4)}°N, ${coords.lng.toFixed(4)}°E`)
    } catch (err: any) {
      playAlertSound()
      toast.alert('GPS Notice', err?.message || 'Could not acquire device GPS.')
    } finally {
      setIsLocatingUser(false)
    }
  }

  // Stop management handlers
  const handleAddStop = () => {
    playClickSound()
    const usedHubIds = new Set([sourceHubId, destHubId, ...stops.map(s => s.hubId)])
    const availableHub = BENGALURU_HUBS.find(h => !usedHubIds.has(h.id)) || BENGALURU_HUBS[4]
    const newStop: RouteStop = {
      id: `stop-${Date.now()}`,
      name: availableHub.name,
      hubId: availableHub.id,
      lat: availableHub.lat,
      lng: availableHub.lng,
      elevationMsl: availableHub.elevationMsl,
    }
    const newStops = [...stops, newStop]
    setStops(newStops)
    updateRoute(sourceHubId, destHubId, selectedAltId, undefined, undefined, newStops, activeRouteType)
    toast.success('Stop Added', `Added ${availableHub.name} to route`)
  }

  const handleRemoveStop = (stopId: string) => {
    playClickSound()
    const newStops = stops.filter(s => s.id !== stopId)
    setStops(newStops)
    updateRoute(sourceHubId, destHubId, selectedAltId, undefined, undefined, newStops, activeRouteType)
    toast.info('Stop Removed', 'Waypoint removed from route')
  }

  const handleStopChange = (stopId: string, hubId: string) => {
    const hub = BENGALURU_HUBS.find(h => h.id === hubId) || EMERGENCY_SHELTERS.find(s => s.id === hubId)
    if (!hub) return
    const newStops = stops.map(s => s.id === stopId ? {
      ...s,
      name: hub.name,
      hubId: hub.id,
      lat: hub.lat,
      lng: hub.lng,
      elevationMsl: hub.elevationMsl,
    } : s)
    setStops(newStops)
    updateRoute(sourceHubId, destHubId, selectedAltId, undefined, undefined, newStops, activeRouteType)
  }

  const handlePickStopOnMap = (stopId?: string) => {
    playClickSound()
    setPickingStopId(stopId || null)
    setClickPickMode('stop')
    toast.info('Map Pinning', 'Click anywhere on map to position this stop')
    setMobileTab('map')
  }

  // Handle map click for custom pin placement
  const handleMapClick = (coords: { lat: number; lng: number }) => {
    if (clickPickMode === 'source') {
      playSuccessSound()
      setCustomSourceCoords(coords)
      setSourceHubId('custom-pin-src')
      setClickPickMode('none')
      updateRoute('custom-pin-src', destHubId, selectedAltId, coords, undefined, stops, activeRouteType)
      toast.success('Start Point Pinned', `Set source at ${coords.lat.toFixed(4)}°N, ${coords.lng.toFixed(4)}°E`)
    } else if (clickPickMode === 'destination') {
      playSuccessSound()
      setCustomDestCoords(coords)
      setDestHubId('custom-pin-dest')
      setClickPickMode('none')
      updateRoute(sourceHubId, 'custom-pin-dest', selectedAltId, undefined, coords, stops, activeRouteType)
      toast.success('Destination Pinned', `Set destination at ${coords.lat.toFixed(4)}°N, ${coords.lng.toFixed(4)}°E`)
    } else if (clickPickMode === 'stop') {
      playSuccessSound()
      setClickPickMode('none')
      let newStops: RouteStop[]
      if (pickingStopId) {
        newStops = stops.map(s => s.id === pickingStopId ? {
          ...s,
          name: `Custom Stop (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`,
          hubId: 'custom-pin-stop',
          lat: coords.lat,
          lng: coords.lng,
        } : s)
      } else {
        const newStop: RouteStop = {
          id: `stop-${Date.now()}`,
          name: `Custom Stop (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`,
          hubId: 'custom-pin-stop',
          lat: coords.lat,
          lng: coords.lng,
        }
        newStops = [...stops, newStop]
      }
      setStops(newStops)
      setPickingStopId(null)
      updateRoute(sourceHubId, destHubId, selectedAltId, undefined, undefined, newStops, activeRouteType)
      toast.success('Stop Pinned', `Waypoint placed at ${coords.lat.toFixed(4)}°N, ${coords.lng.toFixed(4)}°E`)
    }
  }

  // Toggle Route Type
  const handleToggleRouteType = (type: 'safe' | 'normal') => {
    playClickSound()
    setActiveRouteType(type)
    updateRoute(sourceHubId, destHubId, selectedAltId, undefined, undefined, stops, type)
    if (type === 'safe') {
      toast.success('Safe Detour Selected', 'High-ground elevated route evading flood water active.')
    } else {
      toast.alert('Direct Route Selected', 'Normal direct route active. Watch for flooded points!')
    }
  }

  // Start / Exit Navigation Handlers
  const handleStartNavigation = () => {
    playSuccessSound()
    setIsNavigating(true)
    setCurrentNavStep(0)
    setMobileTab('map')
    toast.success('In-App Navigation Active', 'Voice directions enabled. Turn-by-turn guidance started.')
  }

  const handleExitNavigation = () => {
    playClickSound()
    setIsNavigating(false)
    setCurrentNavStep(0)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    toast.info('Navigation Ended', 'Returned to route overview.')
  }

  // Swap Source and Destination
  const handleSwapRoute = () => {
    playClickSound()
    const newSrc = destHubId
    const newDst = sourceHubId
    const newSrcCoords = customDestCoords
    const newDstCoords = sourceHubId === 'my-location' ? (customGpsCoords ? { lat: customGpsCoords.lat, lng: customGpsCoords.lng } : null) : customSourceCoords

    setSourceHubId(newSrc)
    setDestHubId(newDst)
    setCustomSourceCoords(newSrcCoords)
    setCustomDestCoords(newDstCoords)

    updateRoute(newSrc, newDst, selectedAltId, newSrcCoords || undefined, newDstCoords || undefined, stops, activeRouteType)
    toast.info('Route Reversed', 'Swapped source and destination')
  }

  // Route directly to nearest high-ground shelter
  const handleRouteToShelter = (shelter: SafeRouteResult['nearestShelter']) => {
    playSuccessSound()
    setDestHubId(shelter.id)
    setCustomDestCoords(null)
    updateRoute(sourceHubId, shelter.id, selectedAltId, undefined, undefined, stops, activeRouteType)
    setFocusCoords({ lat: shelter.lat, lng: shelter.lng, zoom: 14 })
    toast.info('Evacuation Corridor Plotted', `Navigating to ${shelter.name} (+${shelter.elevationAdvantageM}m MSL)`)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 1440, margin: '0 auto', width: '100%' }}>
      {/* ─── Top Header & Authority Mode Bar ──────────────────── */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(6, 11, 8, 0.90) 100%)',
        border: '1px solid rgba(16, 185, 129, 0.35)',
        borderRadius: 16,
        padding: '16px 22px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 10px',
              borderRadius: 20,
              background: 'rgba(16, 185, 129, 0.2)',
              border: '1px solid rgba(16, 185, 129, 0.5)',
              color: '#34D399',
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: 0.5,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#34D399', boxShadow: '0 0 8px #34D399' }} />
              BENGALURU GIS DEFENSE GRID
            </span>
            <span style={{ fontSize: 11, color: 'var(--tx-muted)' }}>
              {customGpsCoords ? `Live GPS: ${customGpsCoords.lat.toFixed(4)}°N, ${customGpsCoords.lng.toFixed(4)}°E (±${Math.round(customGpsCoords.accuracy || 20)}m)` : 'GPS Ready'}
            </span>
          </div>

          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: '#FFFFFF', letterSpacing: -0.4 }}>
            Flood-Aware Navigation & Defense Grid
          </h1>
        </div>

        {/* Action Header Pills */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleAcquireGps}
            disabled={isLocatingUser}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              background: customGpsCoords ? 'rgba(59, 130, 246, 0.25)' : 'rgba(255, 255, 255, 0.08)',
              border: customGpsCoords ? '1px solid #3B82F6' : '1px solid rgba(255, 255, 255, 0.15)',
              color: customGpsCoords ? '#60A5FA' : '#FFFFFF',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Crosshair size={13} />
            {isLocatingUser ? 'Acquiring GPS...' : customGpsCoords ? '✓ Live GPS Pinned' : '📍 Detect My GPS'}
          </button>

          <button
            type="button"
            onClick={() => handleRouteToShelter(routeResult.nearestShelter)}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
              border: 'none',
              color: '#030604',
              fontSize: 11.5,
              fontWeight: 900,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 0 14px rgba(16, 185, 129, 0.4)',
            }}
          >
            <ShieldCheck size={13} />
            🛡️ Nearest Safe Shelter ({routeResult.nearestShelter.distanceKm} km)
          </button>

          {isAuthority && (
            <div style={{ display: 'flex', gap: 6, borderLeft: '1px solid rgba(255,255,255,0.15)', paddingLeft: 8 }}>
              <button
                onClick={() => { playClickSound(); setAuthorityMapMode('risk'); }}
                style={{
                  padding: '7px 10px',
                  borderRadius: 8,
                  background: authorityMapMode === 'risk' ? '#10B981' : 'rgba(255,255,255,0.06)',
                  border: 'none',
                  color: authorityMapMode === 'risk' ? '#030604' : '#FFFFFF',
                  fontWeight: 800,
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                Map & Routing
              </button>
              <button
                onClick={() => { playClickSound(); setAuthorityMapMode('requirement'); }}
                style={{
                  padding: '7px 10px',
                  borderRadius: 8,
                  background: authorityMapMode === 'requirement' ? '#EF4444' : 'rgba(255,255,255,0.06)',
                  border: 'none',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                Hospitals & Radar
              </button>
            </div>
          )}
        </div>
      </div>

      {authorityMapMode === 'requirement' ? (
        <RequirementMap />
      ) : (
        <>
          {/* ─── Mobile View Mode Switcher (Visible on <= 960px) ─── */}
          <div className="riskmap-mobile-switcher" style={{
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            padding: '6px',
            background: 'rgba(9, 14, 11, 0.95)',
            borderRadius: 12,
            border: '1px solid rgba(255,255,255,0.12)',
            marginBottom: 6,
          }}>
            <button
              type="button"
              onClick={() => { playClickSound(); setMobileTab('planner'); }}
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: mobileTab === 'planner' ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)' : 'rgba(255,255,255,0.05)',
                color: mobileTab === 'planner' ? '#030604' : '#FFFFFF',
                fontWeight: 800,
                fontSize: 12,
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Route size={14} /> 🧭 Route & Stops ({stops.length})
            </button>
            <button
              type="button"
              onClick={() => { playClickSound(); setMobileTab('map'); }}
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: mobileTab === 'map' ? 'linear-gradient(135deg, #4285F4 0%, #1A73E8 100%)' : 'rgba(255,255,255,0.05)',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: 12,
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Map size={14} /> {isNavigating ? '▶️ Live Nav HUD' : '🗺️ Map View'}
            </button>
          </div>

          {/* ─── Main Map & Route Console Layout (Responsive Split-Screen) ─── */}
          <div className={`riskmap-split-container ${mobileTab === 'planner' ? 'mobile-view-planner' : 'mobile-view-map'}`}>

            {/* ─── LEFT COLUMN: Route Planner & Telemetry Console ─── */}
            <div className="riskmap-sidebar">

              {/* Source, Intermediate Stops & Destination Card */}
              <div className="route-planner-card" style={{ padding: '20px 22px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <div style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: 'rgba(16, 185, 129, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid rgba(16, 185, 129, 0.4)',
                    }}>
                      <Route size={16} color="#34D399" />
                    </div>
                    <div>
                      <span style={{ fontSize: 13, fontWeight: 900, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: 0.5, display: 'block' }}>
                        Multi-Stop Route Planner
                      </span>
                      <span style={{ fontSize: 10, color: '#34D399', fontWeight: 700 }}>
                        {stops.length > 0 ? `${stops.length + 2} Point Connected Journey` : 'Point-to-Point Corridor'}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={handleSwapRoute}
                      title="Swap Start and Destination"
                      style={{
                        padding: '6px 10px',
                        borderRadius: 8,
                        background: 'rgba(255, 255, 255, 0.08)',
                        border: '1px solid rgba(255, 255, 255, 0.16)',
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        transition: 'all 0.15s',
                      }}
                    >
                      <ArrowUpDown size={12} color="#34D399" /> Swap
                    </button>
                  </div>
                </div>

                {/* ─── Connected Journey Rail: Source -> Stops -> Destination ─── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
                  
                  {/* 1. START POINT (SOURCE) */}
                  <div style={{
                    background: 'rgba(16, 185, 129, 0.05)',
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                    borderRadius: 12,
                    padding: '12px 14px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <label style={{ fontSize: 11, fontWeight: 900, color: '#34D399', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 8px #10B981' }} />
                        START POINT (ORIGIN):
                      </label>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          type="button"
                          onClick={() => {
                            const nextMode = clickPickMode === 'source' ? 'none' : 'source'
                            setClickPickMode(nextMode)
                            if (nextMode !== 'none') setMobileTab('map')
                          }}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            background: clickPickMode === 'source' ? '#10B981' : 'rgba(255,255,255,0.08)',
                            border: clickPickMode === 'source' ? '1px solid #34D399' : '1px solid rgba(255,255,255,0.12)',
                            color: clickPickMode === 'source' ? '#030604' : '#FFFFFF',
                            fontSize: 10.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <MapPin size={11} /> {clickPickMode === 'source' ? 'Clicking Map...' : 'Pick on Map'}
                        </button>
                      </div>
                    </div>

                    <select
                      value={sourceHubId}
                      onChange={e => {
                        setSourceHubId(e.target.value)
                        updateRoute(e.target.value, destHubId, selectedAltId, undefined, undefined, stops, activeRouteType)
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#07120C',
                        border: '1.5px solid rgba(16, 185, 129, 0.45)',
                        color: '#FFFFFF',
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      {customGpsCoords && (
                        <option value="my-location" style={{ background: '#0a1d13', color: '#34D399' }}>
                          📍 My Live GPS Location ({customGpsCoords.lat.toFixed(3)}, {customGpsCoords.lng.toFixed(3)})
                        </option>
                      )}
                      {customSourceCoords && (
                        <option value="custom-pin-src" style={{ background: '#0a1d13', color: '#34D399' }}>
                          📌 Custom Map Pin ({customSourceCoords.lat.toFixed(3)}, {customSourceCoords.lng.toFixed(3)})
                        </option>
                      )}
                      <optgroup label="🏙️ North Bengaluru & Airport Arterials">
                        {BENGALURU_HUBS.filter(h => h.zone.includes('Yelahanka') || h.zone === 'East').map(h => (
                          <option key={h.id} value={h.id} style={{ background: '#0F1A14', color: '#FFFFFF' }}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏢 East & Tech Corridors (ORR / Whitefield)">
                        {BENGALURU_HUBS.filter(h => h.zone === 'Mahadevapura').map(h => (
                          <option key={h.id} value={h.id} style={{ background: '#0F1A14', color: '#FFFFFF' }}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏛️ Central & South Corridors (Majestic / Koramangala / Silk Board)">
                        {BENGALURU_HUBS.filter(h => ['Central', 'West', 'South', 'Bommanahalli'].includes(h.zone)).map(h => (
                          <option key={h.id} value={h.id} style={{ background: '#0F1A14', color: '#FFFFFF' }}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  {/* ─── INTERMEDIATE STOPS SECTION ─── */}
                  {stops.length > 0 && (
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      padding: '12px',
                      background: 'rgba(245, 158, 11, 0.08)',
                      borderRadius: 14,
                      border: '1.5px dashed rgba(245, 158, 11, 0.45)',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 11, fontWeight: 900, color: '#FBBF24', textTransform: 'uppercase', letterSpacing: 0.5, display: 'flex', alignItems: 'center', gap: 5 }}>
                          <span>🟡</span> Intermediate Stops ({stops.length}):
                        </span>
                        <span style={{ fontSize: 10, color: '#FDE047', fontWeight: 700 }}>Routed in Sequence</span>
                      </div>

                      {stops.map((stop, idx) => (
                        <div key={stop.id} style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                          background: 'rgba(10, 15, 12, 0.75)',
                          borderRadius: 10,
                          padding: '10px',
                          border: '1px solid rgba(245, 158, 11, 0.25)',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: 11.5, fontWeight: 800, color: '#FDE047', display: 'flex', alignItems: 'center', gap: 5 }}>
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#F59E0B' }} />
                              Stop {idx + 1}:
                            </span>
                            <div style={{ display: 'flex', gap: 5 }}>
                              <button
                                type="button"
                                onClick={() => handlePickStopOnMap(stop.id)}
                                style={{
                                  padding: '3px 7px',
                                  borderRadius: 5,
                                  background: 'rgba(255,255,255,0.08)',
                                  border: '1px solid rgba(255,255,255,0.15)',
                                  color: '#FDE047',
                                  fontSize: 10,
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                📌 Map
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveStop(stop.id)}
                                style={{
                                  padding: '3px 7px',
                                  borderRadius: 5,
                                  background: 'rgba(239, 68, 68, 0.2)',
                                  border: '1px solid rgba(239, 68, 68, 0.35)',
                                  color: '#F87171',
                                  fontSize: 10,
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                ✕ Delete
                              </button>
                            </div>
                          </div>

                          <select
                            value={stop.hubId}
                            onChange={e => handleStopChange(stop.id, e.target.value)}
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              borderRadius: 8,
                              background: '#09130D',
                              border: '1px solid rgba(245, 158, 11, 0.4)',
                              color: '#FFFFFF',
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {stop.hubId === 'custom-pin-stop' && (
                              <option value="custom-pin-stop" style={{ background: '#1c1404', color: '#FDE047' }}>
                                📌 {stop.name}
                              </option>
                            )}
                            <optgroup label="🛡️ Verified Safe Havens">
                              {EMERGENCY_SHELTERS.map(s => (
                                <option key={s.id} value={s.id} style={{ background: '#0a1d13', color: '#34D399' }}>
                                  🛡️ {s.name} ({s.elevationMsl}m MSL)
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="🏙️ Bengaluru Arterial Hubs">
                              {BENGALURU_HUBS.map(h => (
                                <option key={h.id} value={h.id} style={{ background: '#0F1A14', color: '#FFFFFF' }}>
                                  {h.name} ({h.zone})
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* + ADD STOP IN BETWEEN BUTTON */}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={handleAddStop}
                      style={{
                        flex: 1,
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.2) 0%, rgba(217, 119, 6, 0.12) 100%)',
                        border: '1.5px dashed #F59E0B',
                        color: '#FDE047',
                        fontSize: 12,
                        fontWeight: 900,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 7,
                        transition: 'all 0.15s',
                        boxShadow: '0 2px 10px rgba(245, 158, 11, 0.15)',
                      }}
                    >
                      <Plus size={15} color="#FDE047" /> + Add Stop in Between
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePickStopOnMap()}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid rgba(255, 255, 255, 0.16)',
                        color: '#FFFFFF',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <MapPin size={13} color="#FBBF24" /> Pick Stop
                    </button>
                  </div>

                  {/* 2. DESTINATION INPUT */}
                  <div style={{
                    background: 'rgba(239, 68, 68, 0.05)',
                    border: '1px solid rgba(239, 68, 68, 0.28)',
                    borderRadius: 12,
                    padding: '12px 14px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <label style={{ fontSize: 11, fontWeight: 900, color: '#F87171', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#EF4444', boxShadow: '0 0 8px #EF4444' }} />
                        DESTINATION (WHERE TO GO):
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const nextMode = clickPickMode === 'destination' ? 'none' : 'destination'
                          setClickPickMode(nextMode)
                          if (nextMode !== 'none') setMobileTab('map')
                        }}
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: clickPickMode === 'destination' ? '#EF4444' : 'rgba(255,255,255,0.08)',
                          border: clickPickMode === 'destination' ? '1px solid #F87171' : '1px solid rgba(255,255,255,0.12)',
                          color: '#FFFFFF',
                          fontSize: 10.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <MapPin size={11} /> {clickPickMode === 'destination' ? 'Clicking Map...' : 'Pick on Map'}
                      </button>
                    </div>

                    <select
                      value={destHubId}
                      onChange={e => {
                        setDestHubId(e.target.value)
                        updateRoute(sourceHubId, e.target.value, selectedAltId, undefined, undefined, stops, activeRouteType)
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#130808',
                        border: '1.5px solid rgba(239, 68, 68, 0.45)',
                        color: '#FFFFFF',
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      {customDestCoords && (
                        <option value="custom-pin-dest" style={{ background: '#1d0c0c', color: '#F87171' }}>
                          📌 Custom Map Pin ({customDestCoords.lat.toFixed(3)}, {customDestCoords.lng.toFixed(3)})
                        </option>
                      )}
                      <optgroup label="🛡️ Verified Safe Havens (Shelters)">
                        {EMERGENCY_SHELTERS.map(s => (
                          <option key={s.id} value={s.id} style={{ background: '#0a1d13', color: '#34D399' }}>
                            🛡️ Safe Haven: {s.name} ({s.elevationMsl}m MSL)
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏙️ North Bengaluru & Airport Corridors">
                        {BENGALURU_HUBS.filter(h => h.zone.includes('Yelahanka') || h.zone === 'East').map(h => (
                          <option key={h.id} value={h.id} style={{ background: '#0F1A14', color: '#FFFFFF' }}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏢 East & Tech Corridors (ORR / Whitefield)">
                        {BENGALURU_HUBS.filter(h => h.zone === 'Mahadevapura').map(h => (
                          <option key={h.id} value={h.id} style={{ background: '#0F1A14', color: '#FFFFFF' }}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏛️ Central & South Corridors (Majestic / Koramangala / Silk Board)">
                        {BENGALURU_HUBS.filter(h => ['Central', 'West', 'South', 'Bommanahalli'].includes(h.zone)).map(h => (
                          <option key={h.id} value={h.id} style={{ background: '#0F1A14', color: '#FFFFFF' }}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                </div>

                {/* Quick Destination Chips */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
                  <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--tx-muted)', letterSpacing: 0.3 }}>QUICK DESTINATIONS:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDestHubId(routeResult.nearestShelter.id)
                      updateRoute(sourceHubId, routeResult.nearestShelter.id, selectedAltId, undefined, undefined, stops, activeRouteType)
                    }}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 6,
                      background: 'rgba(16, 185, 129, 0.2)',
                      border: '1px solid #10B981',
                      color: '#34D399',
                      fontSize: 10.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    🛡️ Nearest Shelter
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDestHubId('airport-kia')
                      updateRoute(sourceHubId, 'airport-kia', selectedAltId, undefined, undefined, stops, activeRouteType)
                    }}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 6,
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      color: '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    ✈️ Airport
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDestHubId('majestic-central')
                      updateRoute(sourceHubId, 'majestic-central', selectedAltId, undefined, undefined, stops, activeRouteType)
                    }}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 6,
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      color: '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    🚆 Majestic
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDestHubId('sh-vic-03')
                      updateRoute(sourceHubId, 'sh-vic-03', selectedAltId, undefined, undefined, stops, activeRouteType)
                    }}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 6,
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      color: '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    🏥 Hospital
                  </button>
                </div>

                {/* ─── DUAL ROUTE SELECTOR: Safe Detour vs Normal Route ─── */}
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  <span style={{ fontSize: 10.5, fontWeight: 900, color: 'var(--tx-muted)', textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', marginBottom: 8 }}>
                    Route Trajectory Mode:
                  </span>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {/* Safe Detour Card */}
                    <div
                      onClick={() => handleToggleRouteType('safe')}
                      style={{
                        padding: '11px 13px',
                        borderRadius: 12,
                        background: activeRouteType === 'safe' ? 'rgba(16, 185, 129, 0.22)' : 'rgba(255, 255, 255, 0.03)',
                        border: activeRouteType === 'safe' ? '2px solid #10B981' : '1px solid rgba(255, 255, 255, 0.08)',
                        cursor: 'pointer',
                        boxShadow: activeRouteType === 'safe' ? '0 0 18px rgba(16, 185, 129, 0.35)' : 'none',
                        transition: 'all 0.15s',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#34D399', fontSize: 11, fontWeight: 900 }}>
                        <ShieldCheck size={14} /> SAFE DETOUR
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 900, color: '#FFFFFF', marginTop: 4 }}>
                        {routeResult.safeDistanceKm} km · <span style={{ color: '#34D399' }}>{routeResult.safeEstMinutes} min</span>
                      </div>
                      <div style={{ fontSize: 9.5, color: '#A7F3D0', marginTop: 3 }}>
                        ✓ 100% Flood-Free bypass
                      </div>
                    </div>

                    {/* Normal Direct Route Card */}
                    <div
                      onClick={() => handleToggleRouteType('normal')}
                      style={{
                        padding: '11px 13px',
                        borderRadius: 12,
                        background: activeRouteType === 'normal' ? 'rgba(245, 158, 11, 0.22)' : 'rgba(255, 255, 255, 0.03)',
                        border: activeRouteType === 'normal' ? '2px solid #F59E0B' : '1px solid rgba(255, 255, 255, 0.08)',
                        cursor: 'pointer',
                        boxShadow: activeRouteType === 'normal' ? '0 0 18px rgba(245, 158, 11, 0.35)' : 'none',
                        transition: 'all 0.15s',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#FBBF24', fontSize: 11, fontWeight: 900 }}>
                        <Navigation size={14} /> NORMAL DIRECT
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 900, color: '#FFFFFF', marginTop: 4 }}>
                        {routeResult.normalDistanceKm} km · <span style={{ color: '#FBBF24' }}>{routeResult.normalEstMinutes} min</span>
                      </div>
                      <div style={{ fontSize: 9.5, color: routeResult.hasFloodHazard ? '#FCA5A5' : '#CBD5E1', marginTop: 3 }}>
                        {routeResult.hasFloodHazard ? '⚠️ Crosses flood water' : 'Direct road path'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Flood Hazard Alert Callout */}
                {routeResult.hasFloodHazard && (
                  <div style={{
                    marginTop: 12,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: activeRouteType === 'safe' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.16)',
                    border: activeRouteType === 'safe' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(239, 68, 68, 0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                  }}>
                    <AlertTriangle size={18} color={activeRouteType === 'safe' ? '#34D399' : '#EF4444'} style={{ flexShrink: 0 }} />
                    <div style={{ fontSize: 11, color: '#FFFFFF' }}>
                      <b style={{ color: activeRouteType === 'safe' ? '#34D399' : '#EF4444' }}>
                        {activeRouteType === 'safe' ? '✓ Choke Point Evaded: ' : '⚠️ Choke Point Warning: '}
                        {routeResult.blockedHazardName} ({routeResult.hazardWaterDepth} flood depth)
                      </b>
                      <div style={{ fontSize: 10.5, color: '#ddd', marginTop: 2 }}>
                        {activeRouteType === 'safe'
                          ? 'Safe route routes along the high-ground ridge avoiding all standing water.'
                          : 'The normal direct road passes through this submerged point.'}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ─── PRIMARY IN-APP TURN-BY-TURN NAVIGATION BUTTON ─── */}
              <button
                type="button"
                onClick={handleStartNavigation}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  padding: '15px 20px',
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                  color: '#030604',
                  fontWeight: 900,
                  fontSize: 14.5,
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 6px 24px rgba(16, 185, 129, 0.55)',
                  letterSpacing: 0.3,
                  width: '100%',
                  transition: 'all 0.2s',
                }}
              >
                <Play size={18} fill="#030604" /> ▶️ Start Turn-by-Turn Navigation (In-App)
              </button>

              {/* Secondary Google Maps Link for external drivers */}
              <div style={{ textAlign: 'center' }}>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${routeResult.source.lat},${routeResult.source.lng}&destination=${routeResult.destination.lat},${routeResult.destination.lng}&travelmode=driving`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontSize: 11,
                    color: '#60A5FA',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Navigation size={12} /> Or launch in Google Maps mobile app
                </a>
              </div>

              {/* ─── ALTERNATIVE SAFE ROUTES SELECTOR ─── */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--tx-muted)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Available Safe Route Options:
                </span>

                {routeResult.alternatives.map((alt, idx) => {
                  const isSelected = alt.id === selectedAltId
                  return (
                    <motion.div
                      key={alt.id}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => {
                        playClickSound()
                        updateRoute(sourceHubId, destHubId, alt.id, undefined, undefined, stops, activeRouteType)
                      }}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 12,
                        background: isSelected ? 'rgba(16, 185, 129, 0.16)' : 'rgba(255, 255, 255, 0.03)',
                        border: isSelected ? '1.5px solid #10B981' : '1px solid rgba(255, 255, 255, 0.08)',
                        cursor: 'pointer',
                        boxShadow: isSelected ? '0 0 16px rgba(16, 185, 129, 0.25)' : 'none',
                        transition: 'all 0.15s',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            background: isSelected ? '#10B981' : 'rgba(255,255,255,0.1)',
                            color: isSelected ? '#030604' : '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 10,
                            fontWeight: 900,
                          }}>
                            {idx + 1}
                          </span>
                          <b style={{ color: isSelected ? '#34D399' : '#FFFFFF', fontSize: 12.5 }}>
                            {alt.title}
                          </b>
                        </div>
                        <span style={{
                          fontSize: 9.5,
                          fontWeight: 800,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: `${alt.badgeColor}25`,
                          color: alt.badgeColor,
                          border: `1px solid ${alt.badgeColor}50`,
                        }}>
                          {alt.badge}
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, fontSize: 11.5 }}>
                        <div style={{ color: '#FFFFFF', fontWeight: 800 }}>
                          {alt.distanceKm} km · <span style={{ color: '#34D399' }}>~{alt.estMinutes} mins</span>
                        </div>
                        <div style={{ color: 'var(--tx-muted)', fontSize: 10.5 }}>
                          Safety Score: <b style={{ color: '#10B981' }}>{alt.floodSafetyScore}%</b>
                        </div>
                      </div>

                      <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.65)', marginTop: 4 }}>
                        {alt.description}
                      </div>
                    </motion.div>
                  )
                })}
              </div>

              {/* ─── NEAREST HIGH-GROUND SAFE SHELTER CARD ─── */}
              <div className="bento-card" style={{
                padding: '14px 16px',
                background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.10) 0%, rgba(9, 14, 11, 0.95) 100%)',
                border: '1px solid rgba(52, 211, 153, 0.35)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: '#34D399', textTransform: 'uppercase', letterSpacing: 0.5, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <ShieldCheck size={13} /> NEAREST SAFE HAVEN
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#38BDF8', padding: '1px 6px', borderRadius: 4, background: 'rgba(56, 189, 248, 0.15)' }}>
                    +{routeResult.nearestShelter.elevationAdvantageM}m MSL HIGH GROUND
                  </span>
                </div>

                <b style={{ color: '#FFFFFF', fontSize: 13, display: 'block' }}>
                  {routeResult.nearestShelter.name}
                </b>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11, color: 'rgba(255,255,255,0.75)' }}>
                  <span>Distance: <b>{routeResult.nearestShelter.distanceKm} km</b> (~{routeResult.nearestShelter.walkMinutes} min walk)</span>
                  <span>Beds: <b style={{ color: '#10B981' }}>{routeResult.nearestShelter.availableBeds} ready</b></span>
                </div>

                <button
                  type="button"
                  onClick={() => handleRouteToShelter(routeResult.nearestShelter)}
                  className="btn-shiny"
                  style={{ width: '100%', justifyContent: 'center', padding: '8px 12px', fontSize: 11.5, marginTop: 10 }}
                >
                  <Navigation size={12} /> Navigate to this Safe Haven
                </button>
              </div>

              {/* ─── TURN-BY-TURN INSTRUCTIONS ACCORDION ─── */}
              <div className="bento-card" style={{ padding: '12px 16px' }}>
                <div
                  onClick={() => setShowInstructions(!showInstructions)}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                >
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Compass size={14} color="#10B981" /> Turn-by-Turn Guidance ({routeResult.instructions.length} steps)
                  </span>
                  {showInstructions ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>

                {showInstructions && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                    {routeResult.instructions.map(inst => (
                      <div
                        key={inst.step}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 6,
                          background: inst.isSafetyWarning ? 'rgba(239, 68, 68, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                          border: inst.isSafetyWarning ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid rgba(255, 255, 255, 0.05)',
                          fontSize: 11,
                          color: inst.isSafetyWarning ? '#FCA5A5' : 'rgba(255, 255, 255, 0.85)',
                        }}
                      >
                        <b style={{ color: inst.isSafetyWarning ? '#EF4444' : '#34D399', marginRight: 5 }}>Step {inst.step}:</b>
                        {inst.text} <span style={{ color: 'var(--tx-muted)', marginLeft: 4 }}>({inst.distance})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ─── RIGHT COLUMN: Interactive Real Black-Theme Map ─── */}
            <div className="riskmap-map-wrapper">
              <RealBengaluruMap
                initialTheme="wholesome"
                weatherCondition={weather.condition}
                weatherTemp={weather.currentTemp}
                routeResult={routeResult}
                userLiveCoords={customGpsCoords}
                onSelectShelter={id => {
                  const s = EMERGENCY_SHELTERS.find(x => x.id === id)
                  if (s) handleRouteToShelter({
                    ...s,
                    distanceKm: 2.1,
                    walkMinutes: 25,
                    elevationAdvantageM: 20,
                  })
                }}
                onMapClick={handleMapClick}
                focusCoords={focusCoords}
                height="100%"
                clickMode={clickPickMode}
                isNavigating={isNavigating}
                currentNavStep={currentNavStep}
                onExitNavigation={handleExitNavigation}
                onChangeNavStep={step => setCurrentNavStep(step)}
                activeRouteType={activeRouteType}
              />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
