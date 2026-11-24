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
import { MagnetButton } from '../components/reactbits'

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
        toast.success('Live Location Acquired', `Location pinned in ${loc.nearestZone} (±${Math.round(loc.accuracy)}m)`)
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
      toast.alert('Hazard Evaded', `Diverted around ${res.blockedHazardName} (${res.hazardWaterDepth} standing water)`)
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
      toast.success('Live GPS Acquired', `${loc.nearestZone} Zone · ${coords.lat.toFixed(4)}°N, ${coords.lng.toFixed(4)}°E`)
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
      toast.alert('Direct Route Selected', 'Direct route active. Be mindful of low-lying flood points!')
    }
  }

  // Start / Exit Navigation Handlers
  const handleStartNavigation = () => {
    playSuccessSound()
    setIsNavigating(true)
    setCurrentNavStep(0)
    setMobileTab('map')
    toast.success('Navigation Started', 'In-app turn-by-turn guidance and audio instructions active.')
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
      {/* ─── Top Header & Mode Bar ──────────────────── */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: 14,
        padding: '14px 20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '2px 8px',
              borderRadius: 6,
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#065F46',
              fontSize: 11,
              fontWeight: 600,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#059669' }} />
              BENGALURU GIS ROUTING
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>
              {customGpsCoords ? `Live GPS: ${customGpsCoords.lat.toFixed(4)}°N, ${customGpsCoords.lng.toFixed(4)}°E (±${Math.round(customGpsCoords.accuracy || 20)}m)` : 'GPS Ready'}
            </span>
          </div>

          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#0F172A', letterSpacing: -0.3 }}>
            Flood-Aware Navigation & Evacuation Routes
          </h1>
        </div>

        {/* Action Header Buttons */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleAcquireGps}
            disabled={isLocatingUser}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              background: customGpsCoords ? '#EFF6FF' : '#FFFFFF',
              border: customGpsCoords ? '1px solid #93C5FD' : '1px solid #CBD5E1',
              color: customGpsCoords ? '#1D4ED8' : '#334155',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Crosshair size={13} />
            {isLocatingUser ? 'Acquiring GPS...' : customGpsCoords ? '✓ Live GPS Pinned' : '📍 Detect My GPS'}
          </button>

          <button
            type="button"
            onClick={() => handleRouteToShelter(routeResult.nearestShelter)}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              background: '#059669',
              border: 'none',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              boxShadow: '0 1px 3px rgba(5, 150, 105, 0.25)',
            }}
          >
            <ShieldCheck size={13} />
            Nearest Shelter ({routeResult.nearestShelter.distanceKm} km)
          </button>

          {isAuthority && (
            <div style={{ display: 'flex', gap: 6, borderLeft: '1px solid #E2E8F0', paddingLeft: 8 }}>
              <button
                onClick={() => { playClickSound(); setAuthorityMapMode('risk'); }}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  background: authorityMapMode === 'risk' ? '#059669' : '#F1F5F9',
                  border: 'none',
                  color: authorityMapMode === 'risk' ? '#FFFFFF' : '#475569',
                  fontWeight: 600,
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                Map & Routing
              </button>
              <button
                onClick={() => { playClickSound(); setAuthorityMapMode('requirement'); }}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  background: authorityMapMode === 'requirement' ? '#DC2626' : '#F1F5F9',
                  border: 'none',
                  color: authorityMapMode === 'requirement' ? '#FFFFFF' : '#475569',
                  fontWeight: 600,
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
            padding: '4px',
            background: '#FFFFFF',
            borderRadius: 10,
            border: '1px solid #E2E8F0',
            marginBottom: 6,
          }}>
            <button
              type="button"
              onClick={() => { playClickSound(); setMobileTab('planner'); }}
              style={{
                padding: '9px 12px',
                borderRadius: 7,
                background: mobileTab === 'planner' ? '#059669' : '#F8FAFC',
                color: mobileTab === 'planner' ? '#FFFFFF' : '#475569',
                fontWeight: 600,
                fontSize: 12,
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Route size={14} /> 🧭 Route Planner ({stops.length})
            </button>
            <button
              type="button"
              onClick={() => { playClickSound(); setMobileTab('map'); }}
              style={{
                padding: '9px 12px',
                borderRadius: 7,
                background: mobileTab === 'map' ? '#059669' : '#F8FAFC',
                color: mobileTab === 'map' ? '#FFFFFF' : '#475569',
                fontWeight: 600,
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

          {/* ─── Main Map & Route Console Layout ─── */}
          <div className={`riskmap-split-container ${mobileTab === 'planner' ? 'mobile-view-planner' : 'mobile-view-map'}`}>

            {/* ─── LEFT COLUMN: Route Planner & Telemetry Console ─── */}
            <div className="riskmap-sidebar">

              {/* Source, Intermediate Stops & Destination Card */}
              <div className="route-planner-card" style={{ padding: '18px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      background: '#ECFDF5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid #A7F3D0',
                    }}>
                      <Route size={15} color="#059669" />
                    </div>
                    <div>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', display: 'block' }}>
                        Multi-Stop Route Planner
                      </span>
                      <span style={{ fontSize: 11, color: '#059669', fontWeight: 600 }}>
                        {stops.length > 0 ? `${stops.length + 2} Point Connected Journey` : 'Point-to-Point Safe Corridor'}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={handleSwapRoute}
                      title="Swap Start and Destination"
                      style={{
                        padding: '5px 9px',
                        borderRadius: 6,
                        background: '#F1F5F9',
                        border: '1px solid #CBD5E1',
                        color: '#334155',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <ArrowUpDown size={12} color="#059669" /> Swap
                    </button>
                  </div>
                </div>

                {/* ─── Connected Journey Rail: Source -> Stops -> Destination ─── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, position: 'relative' }}>
                  
                  {/* 1. START POINT (SOURCE) */}
                  <div style={{
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: 10,
                    padding: '10px 12px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <label style={{ fontSize: 11, fontWeight: 700, color: '#047857', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#059669' }} />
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
                            padding: '3px 7px',
                            borderRadius: 5,
                            background: clickPickMode === 'source' ? '#059669' : '#FFFFFF',
                            border: clickPickMode === 'source' ? '1px solid #059669' : '1px solid #CBD5E1',
                            color: clickPickMode === 'source' ? '#FFFFFF' : '#334155',
                            fontSize: 10.5,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 3,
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
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        color: '#0F172A',
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      {customGpsCoords && (
                        <option value="my-location">
                          📍 My Live GPS Location ({customGpsCoords.lat.toFixed(3)}, {customGpsCoords.lng.toFixed(3)})
                        </option>
                      )}
                      {customSourceCoords && (
                        <option value="custom-pin-src">
                          📌 Custom Map Pin ({customSourceCoords.lat.toFixed(3)}, {customSourceCoords.lng.toFixed(3)})
                        </option>
                      )}
                      <optgroup label="🏙️ North Bengaluru & Airport Arterials">
                        {BENGALURU_HUBS.filter(h => h.zone.includes('Yelahanka') || h.zone === 'East').map(h => (
                          <option key={h.id} value={h.id}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏢 East & Tech Corridors (ORR / Whitefield)">
                        {BENGALURU_HUBS.filter(h => h.zone === 'Mahadevapura').map(h => (
                          <option key={h.id} value={h.id}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏛️ Central & South Corridors (Majestic / Koramangala / Silk Board)">
                        {BENGALURU_HUBS.filter(h => ['Central', 'West', 'South', 'Bommanahalli'].includes(h.zone)).map(h => (
                          <option key={h.id} value={h.id}>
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
                      padding: '10px 12px',
                      background: '#FFFBEB',
                      borderRadius: 10,
                      border: '1px dashed #FDE68A',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#92400E', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span>🟡</span> Intermediate Stops ({stops.length}):
                        </span>
                        <span style={{ fontSize: 10, color: '#B45309', fontWeight: 600 }}>Routed in Sequence</span>
                      </div>

                      {stops.map((stop, idx) => (
                        <div key={stop.id} style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 5,
                          background: '#FFFFFF',
                          borderRadius: 8,
                          padding: '8px 10px',
                          border: '1px solid #FCD34D',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#B45309', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#D97706' }} />
                              Stop {idx + 1}:
                            </span>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <button
                                type="button"
                                onClick={() => handlePickStopOnMap(stop.id)}
                                style={{
                                  padding: '2px 6px',
                                  borderRadius: 4,
                                  background: '#FEF3C7',
                                  border: '1px solid #FDE68A',
                                  color: '#92400E',
                                  fontSize: 10,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                📌 Map
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveStop(stop.id)}
                                style={{
                                  padding: '2px 6px',
                                  borderRadius: 4,
                                  background: '#FEE2E2',
                                  border: '1px solid #FECACA',
                                  color: '#DC2626',
                                  fontSize: 10,
                                  fontWeight: 600,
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
                              padding: '6px 8px',
                              borderRadius: 6,
                              background: '#FFFFFF',
                              border: '1px solid #CBD5E1',
                              color: '#0F172A',
                              fontSize: 12,
                              cursor: 'pointer',
                            }}
                          >
                            {stop.hubId === 'custom-pin-stop' && (
                              <option value="custom-pin-stop">
                                📌 {stop.name}
                              </option>
                            )}
                            <optgroup label="🛡️ Verified Safe Havens">
                              {EMERGENCY_SHELTERS.map(s => (
                                <option key={s.id} value={s.id}>
                                  🛡️ {s.name} ({s.elevationMsl}m MSL)
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="🏙️ Bengaluru Arterial Hubs">
                              {BENGALURU_HUBS.map(h => (
                                <option key={h.id} value={h.id}>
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
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: '#FEF3C7',
                        border: '1px dashed #F59E0B',
                        color: '#92400E',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <Plus size={14} color="#92400E" /> + Add Stop in Between
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePickStopOnMap()}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        color: '#334155',
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <MapPin size={12} color="#D97706" /> Pick Stop
                    </button>
                  </div>

                  {/* 2. DESTINATION INPUT */}
                  <div style={{
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: 10,
                    padding: '10px 12px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <label style={{ fontSize: 11, fontWeight: 700, color: '#B91C1C', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#DC2626' }} />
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
                          padding: '3px 7px',
                          borderRadius: 5,
                          background: clickPickMode === 'destination' ? '#DC2626' : '#FFFFFF',
                          border: clickPickMode === 'destination' ? '1px solid #DC2626' : '1px solid #CBD5E1',
                          color: clickPickMode === 'destination' ? '#FFFFFF' : '#334155',
                          fontSize: 10.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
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
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: '#FFFFFF',
                        border: '1px solid #FCA5A5',
                        color: '#0F172A',
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      {customDestCoords && (
                        <option value="custom-pin-dest">
                          📌 Custom Map Pin ({customDestCoords.lat.toFixed(3)}, {customDestCoords.lng.toFixed(3)})
                        </option>
                      )}
                      <optgroup label="🛡️ Verified Safe Havens (Shelters)">
                        {EMERGENCY_SHELTERS.map(s => (
                          <option key={s.id} value={s.id}>
                            🛡️ Safe Haven: {s.name} ({s.elevationMsl}m MSL)
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏙️ North Bengaluru & Airport Corridors">
                        {BENGALURU_HUBS.filter(h => h.zone.includes('Yelahanka') || h.zone === 'East').map(h => (
                          <option key={h.id} value={h.id}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏢 East & Tech Corridors (ORR / Whitefield)">
                        {BENGALURU_HUBS.filter(h => h.zone === 'Mahadevapura').map(h => (
                          <option key={h.id} value={h.id}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏛️ Central & South Corridors (Majestic / Koramangala / Silk Board)">
                        {BENGALURU_HUBS.filter(h => ['Central', 'West', 'South', 'Bommanahalli'].includes(h.zone)).map(h => (
                          <option key={h.id} value={h.id}>
                            {h.name} ({h.zone})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                </div>

                {/* Quick Destination Chips */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#64748B', letterSpacing: 0.3 }}>QUICK DESTINATIONS:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDestHubId(routeResult.nearestShelter.id)
                      updateRoute(sourceHubId, routeResult.nearestShelter.id, selectedAltId, undefined, undefined, stops, activeRouteType)
                    }}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      color: '#047857',
                      fontSize: 11,
                      fontWeight: 600,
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
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      color: '#334155',
                      fontSize: 11,
                      fontWeight: 500,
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
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      color: '#334155',
                      fontSize: 11,
                      fontWeight: 500,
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
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      color: '#334155',
                      fontSize: 11,
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    🏥 Hospital
                  </button>
                </div>

                {/* ─── DUAL ROUTE SELECTOR: Safe Detour vs Normal Route ─── */}
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #E2E8F0' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.3, display: 'block', marginBottom: 8 }}>
                    Route Mode:
                  </span>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {/* Safe Detour Card */}
                    <div
                      onClick={() => handleToggleRouteType('safe')}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: activeRouteType === 'safe' ? '#ECFDF5' : '#F8FAFC',
                        border: activeRouteType === 'safe' ? '2px solid #059669' : '1px solid #CBD5E1',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#047857', fontSize: 11, fontWeight: 700 }}>
                        <ShieldCheck size={14} /> SAFE DETOUR
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>
                        {routeResult.safeDistanceKm} km · <span style={{ color: '#059669' }}>{routeResult.safeEstMinutes} min</span>
                      </div>
                      <div style={{ fontSize: 10, color: '#047857', marginTop: 2 }}>
                        ✓ Flood-free elevated path
                      </div>
                    </div>

                    {/* Normal Direct Route Card */}
                    <div
                      onClick={() => handleToggleRouteType('normal')}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: activeRouteType === 'normal' ? '#FEF3C7' : '#F8FAFC',
                        border: activeRouteType === 'normal' ? '2px solid #D97706' : '1px solid #CBD5E1',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#B45309', fontSize: 11, fontWeight: 700 }}>
                        <Navigation size={14} /> DIRECT ROUTE
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>
                        {routeResult.normalDistanceKm} km · <span style={{ color: '#D97706' }}>{routeResult.normalEstMinutes} min</span>
                      </div>
                      <div style={{ fontSize: 10, color: routeResult.hasFloodHazard ? '#DC2626' : '#64748B', marginTop: 2 }}>
                        {routeResult.hasFloodHazard ? '⚠️ Crosses flood water' : 'Direct path'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Flood Hazard Alert Callout */}
                {routeResult.hasFloodHazard && (
                  <div style={{
                    marginTop: 12,
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: activeRouteType === 'safe' ? '#ECFDF5' : '#FEF2F2',
                    border: activeRouteType === 'safe' ? '1px solid #A7F3D0' : '1px solid #FECACA',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                  }}>
                    <AlertTriangle size={17} color={activeRouteType === 'safe' ? '#059669' : '#DC2626'} style={{ flexShrink: 0 }} />
                    <div style={{ fontSize: 11, color: '#0F172A' }}>
                      <b style={{ color: activeRouteType === 'safe' ? '#047857' : '#DC2626' }}>
                        {activeRouteType === 'safe' ? '✓ Choke Point Evaded: ' : '⚠️ Waterlogged Choke Point: '}
                        {routeResult.blockedHazardName} ({routeResult.hazardWaterDepth} standing water)
                      </b>
                      <div style={{ fontSize: 10.5, color: '#475569', marginTop: 2 }}>
                        {activeRouteType === 'safe'
                          ? 'Safe route detours along high-ground corridors evading waterlogged spots.'
                          : 'The normal direct road crosses this submerged underpass.'}
                      </div>
                    </div>
                  </div>
                )}

                {/* ─── PRIMARY IN-APP NAVIGATION CTA BUTTON ─── */}
                <MagnetButton
                  onClick={handleStartNavigation}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    marginTop: 14,
                    padding: '12px 20px',
                    borderRadius: 10,
                    background: '#059669',
                    color: '#FFFFFF',
                    fontWeight: 600,
                    fontSize: 14,
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 2px 10px rgba(5, 150, 105, 0.25)',
                    width: '100%',
                  }}
                >
                  <Play size={16} fill="#FFFFFF" /> Start Turn-by-Turn Navigation
                </MagnetButton>
              </div>

              {/* ─── TURN-BY-TURN INSTRUCTIONS ACCORDION ─── */}
              <div className="card" style={{ padding: '12px 16px' }}>
                <div
                  onClick={() => setShowInstructions(!showInstructions)}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                >
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Compass size={15} color="#059669" /> Turn-by-Turn Guidance ({routeResult.instructions.length} steps)
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ fontSize: 11, color: '#059669', fontWeight: 600 }}>
                      {showInstructions ? 'Hide Steps' : 'View Steps'}
                    </span>
                    {showInstructions ? <ChevronUp size={15} color="#059669" /> : <ChevronDown size={15} color="#059669" />}
                  </div>
                </div>

                {showInstructions && (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    marginTop: 10,
                    maxHeight: '240px',
                    overflowY: 'auto',
                    paddingRight: 4,
                  }}>
                    {routeResult.instructions.map(inst => (
                      <div
                        key={inst.step}
                        style={{
                          padding: '7px 10px',
                          borderRadius: 6,
                          background: inst.isSafetyWarning ? '#FEF2F2' : '#F8FAFC',
                          border: inst.isSafetyWarning ? '1px solid #FECACA' : '1px solid #E2E8F0',
                          fontSize: 11.5,
                          color: inst.isSafetyWarning ? '#991B1B' : '#1E293B',
                        }}
                      >
                        <b style={{ color: inst.isSafetyWarning ? '#DC2626' : '#059669', marginRight: 5 }}>Step {inst.step}:</b>
                        {inst.text} <span style={{ color: '#64748B', marginLeft: 4 }}>({inst.distance})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ─── NEAREST HIGH-GROUND SAFE SHELTER CARD ─── */}
              <div
                className="card"
                style={{
                  padding: '14px 16px',
                  background: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#047857', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <ShieldCheck size={13} /> NEAREST SAFE HAVEN
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#0369A1', padding: '1px 6px', borderRadius: 4, background: '#E0F2FE' }}>
                    +{routeResult.nearestShelter.elevationAdvantageM}m MSL HIGH GROUND
                  </span>
                </div>

                <b style={{ color: '#0F172A', fontSize: 13, display: 'block' }}>
                  {routeResult.nearestShelter.name}
                </b>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11, color: '#475569' }}>
                  <span>Distance: <b>{routeResult.nearestShelter.distanceKm} km</b> (~{routeResult.nearestShelter.walkMinutes} min walk)</span>
                  <span>Beds: <b style={{ color: '#059669' }}>{routeResult.nearestShelter.availableBeds} ready</b></span>
                </div>

                <button
                  type="button"
                  onClick={() => handleRouteToShelter(routeResult.nearestShelter)}
                  className="btn-primary"
                  style={{ width: '100%', justifyContent: 'center', padding: '7px 12px', fontSize: 11.5, marginTop: 10 }}
                >
                  <Navigation size={12} /> Navigate to this Safe Haven
                </button>
              </div>
            </div>

            {/* ─── RIGHT COLUMN: Interactive Cartography Map ─── */}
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
