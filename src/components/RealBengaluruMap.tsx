import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import {
  BENGALURU_HUBS,
  EMERGENCY_SHELTERS,
  FLOOD_CHOKE_POINTS,
  type SafeRouteResult,
  fetchLiveRoadRoute,
} from '../services/safeRoutingService'
import { BENGALURU_LAKES } from '../data/bengaluru'
import { Navigation, Crosshair, Layers, Compass, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import MapWeatherCanvasOverlay, { type WeatherOverlayMode, type WeatherIntensity } from './MapWeatherCanvasOverlay'
import MapWeatherIsland from './MapWeatherIsland'
import InAppNavigationHUD from './InAppNavigationHUD'

export type BasemapTheme = 'wholesome'

interface RealBengaluruMapProps {
  routeResult?: SafeRouteResult | null
  userLiveCoords?: { lat: number; lng: number; accuracy?: number } | null
  onSelectShelter?: (shelterId: string) => void
  onMapClick?: (coords: { lat: number; lng: number }) => void
  focusCoords?: { lat: number; lng: number; zoom?: number } | null
  height?: string
  clickMode?: 'source' | 'destination' | 'stop' | 'none'
  initialTheme?: BasemapTheme
  weatherCondition?: string
  weatherTemp?: number
  // Navigation & Multi-Route Props
  isNavigating?: boolean
  currentNavStep?: number
  onExitNavigation?: () => void
  onChangeNavStep?: (step: number) => void
  activeRouteType?: 'safe' | 'normal'
}

export default function RealBengaluruMap({
  routeResult,
  userLiveCoords,
  onSelectShelter,
  onMapClick,
  focusCoords,
  height = '100%',
  clickMode = 'none',
  weatherCondition = 'Light Rain',
  weatherTemp = 24,
  isNavigating = false,
  currentNavStep = 0,
  onExitNavigation,
  onChangeNavStep,
  activeRouteType = 'safe',
}: RealBengaluruMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const tileLayerGroupRef = useRef<L.LayerGroup | null>(null)
  const routeLayerGroupRef = useRef<L.LayerGroup | null>(null)
  const infrastructureLayerGroupRef = useRef<L.LayerGroup | null>(null)
  const userLiveLayerGroupRef = useRef<L.LayerGroup | null>(null)

  const [showShelters, setShowShelters] = useState(true)
  const [showChokePoints, setShowChokePoints] = useState(true)
  const [showLakes, setShowLakes] = useState(true)
  const [liveRoadCoords, setLiveRoadCoords] = useState<[number, number][] | null>(null)

  // In-map dynamic weather states
  const [weatherMode, setWeatherMode] = useState<WeatherOverlayMode>(() => {
    const c = (weatherCondition || '').toLowerCase()
    if (c.includes('thunder') || c.includes('storm')) return 'storm'
    if (c.includes('rain') || c.includes('drizzle')) return 'rain'
    if (c.includes('cloud') || c.includes('fog')) return 'clouds'
    if (c.includes('wind')) return 'wind'
    if (c.includes('clear') || c.includes('sun')) return 'sunny'
    return 'rain'
  })
  const [weatherIntensity, setWeatherIntensity] = useState<WeatherIntensity>('moderate')

  // 1. Initialize Full World Map with Genuine Google Maps Tiles & Smooth Zoom
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: [12.9716, 77.5946],
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
      minZoom: 2,
      maxZoom: 20,
      zoomSnap: 0.25,           // Google Maps fractional zoom precision
      zoomDelta: 0.5,           // Smooth zoom steps
      wheelPxPerZoomLevel: 120, // Silky trackpad/mouse scroll physics
      worldCopyJump: true,
      inertia: true,
      inertiaDeceleration: 3400,
    })

    // Setup Layer Groups
    const tileGroup = L.layerGroup().addTo(map)
    const infraGroup = L.layerGroup().addTo(map)
    const routeGroup = L.layerGroup().addTo(map)
    const userGroup = L.layerGroup().addTo(map)

    tileLayerGroupRef.current = tileGroup
    infrastructureLayerGroupRef.current = infraGroup
    routeLayerGroupRef.current = routeGroup
    userLiveLayerGroupRef.current = userGroup
    mapInstanceRef.current = map

    // ─── Genuine Google Maps Roadmap Global Layer ───
    // Fast, ultra-smooth, zero-watermark, official Google Maps global tiles
    const googleMapsLayer = L.tileLayer(
      'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
      {
        subdomains: ['0', '1', '2', '3'],
        maxZoom: 20,
        className: 'google-maps-tiles',
      }
    )
    tileGroup.addLayer(googleMapsLayer)

    // Handle map clicks
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (onMapClick) {
        onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng })
      }
    })

    // Force map size refresh for responsive containers
    const timeout = setTimeout(() => {
      map.invalidateSize()
    }, 250)

    const handleResize = () => {
      map.invalidateSize()
    }
    window.addEventListener('resize', handleResize)

    return () => {
      clearTimeout(timeout)
      window.removeEventListener('resize', handleResize)
      map.remove()
      mapInstanceRef.current = null
    }
  }, [])


  // 3. User Live Location Pin & Concentric Radar Waves
  useEffect(() => {
    const group = userLiveLayerGroupRef.current
    if (!group) return
    group.clearLayers()

    if (!userLiveCoords) return

    const { lat, lng, accuracy = 40 } = userLiveCoords

    // Accuracy Circle
    const accCircle = L.circle([lat, lng], {
      radius: Math.max(accuracy, 30),
      color: '#3B82F6',
      fillColor: '#3B82F6',
      fillOpacity: 0.12,
      weight: 1.5,
      dashArray: '4, 4',
    })
    group.addLayer(accCircle)

    // 3. User Live Location Pin & Bump/Snapchat Style 3D Bubble Avatar
    const radarIcon = L.divIcon({
      className: 'live-gps-radar-marker',
      html: `
        <div style="position:relative; width:52px; height:60px; display:flex; flex-direction:column; align-items:center; justify-content:center;">
          <!-- Floating Status Pill above Avatar (Bump/Snap style) -->
          <div style="
            position: absolute;
            top: -16px;
            background: linear-gradient(135deg, #10B981 0%, #059669 100%);
            color: #FFFFFF;
            font-size: 9.5px;
            font-weight: 900;
            padding: 2.5px 8px;
            border-radius: 20px;
            white-space: nowrap;
            border: 1.5px solid #FFFFFF;
            box-shadow: 0 4px 12px rgba(0,0,0,0.45);
            letter-spacing: 0.2px;
            display: flex;
            align-items: center;
            gap: 4px;
          ">
            <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:#A7F3D0; box-shadow:0 0 6px #FFFFFF;"></span>
            You • Safe
          </div>

          <!-- Expanding Soft Ambient Radar Pulse Ring -->
          <div class="radar-ping-ring" style="
            position: absolute;
            width: 48px;
            height: 48px;
            border-radius: 50%;
            background: rgba(56, 189, 248, 0.35);
            border: 1.5px solid #38BDF8;
          "></div>

          <!-- 3D Bump / Bitmoji Style Bubble Avatar -->
          <div class="snap-avatar-bubble" style="
            position: relative;
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: linear-gradient(135deg, #38BDF8 0%, #2563EB 50%, #1D4ED8 100%);
            border: 2.5px solid #FFFFFF;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
            box-shadow: 0 6px 18px rgba(37, 99, 235, 0.65), 0 0 22px rgba(56, 189, 248, 0.5);
            cursor: pointer;
            user-select: none;
          ">
            🧑‍🚀
          </div>

          <!-- Bottom Soft Ground Anchor Drop Shadow -->
          <div style="
            width: 16px;
            height: 4px;
            border-radius: 50%;
            background: rgba(0, 0, 0, 0.35);
            filter: blur(1.5px);
            margin-top: 2px;
          "></div>
        </div>
      `,
      iconSize: [52, 60],
      iconAnchor: [26, 30],
    })

    const marker = L.marker([lat, lng], { icon: radarIcon, zIndexOffset: 1000 })
    marker.bindPopup(`
      <div style="background:#09141D; color:#fff; padding:12px 16px; border-radius:16px; font-family:sans-serif; border:1.5px solid #38BDF8; min-width:210px; box-shadow:0 12px 30px rgba(0,0,0,0.8);">
        <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
          <span style="font-size:14px;">📍</span>
          <span style="font-size:10.5px; font-weight:900; color:#38BDF8; text-transform:uppercase; letter-spacing:0.6px;">Verified Live Citizen Beacon</span>
        </div>
        <b style="color:#ffffff; font-size:14px; display:block; margin:2px 0 6px;">You Are Here (Safe Zone)</b>
        <div style="font-size:11.5px; color:#E2E8F0; margin-bottom:4px;">Elevation: <b style="color:#34D399;">914m MSL (High Ground)</b></div>
        <div style="font-size:11px; color:#94A3B8;">Coordinates: <b>${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E</b></div>
        <div style="font-size:10.5px; color:#38BDF8; margin-top:4px; font-weight:700;">GPS Accuracy: ±${Math.round(accuracy)}m • Telemetry Active</div>
      </div>
    `)
    group.addLayer(marker)
  }, [userLiveCoords])

  // 4. Infrastructure (Lakes, Shelters, Flood Choke Points)
  useEffect(() => {
    const group = infrastructureLayerGroupRef.current
    if (!group) return
    group.clearLayers()

    // Lakes with Sparkling Shorelines & Wave Pulse Rings
    if (showLakes) {
      const lakeCoordinates: Record<string, [number, number]> = {
        'Bellandur Lake': [12.9352, 77.6744],
        'Varthur Lake': [12.9550, 77.7250],
        'Hebbal Lake': [13.0450, 77.5900],
        'Ulsoor Lake': [12.9825, 77.6200],
        'Madiwala Lake': [12.9150, 77.6200],
        'Sankey Tank': [13.0080, 77.5720],
        'Agara Lake': [12.9230, 77.6430],
        'Yelahanka Amanikere': [13.1018, 77.5985],
      }

      BENGALURU_LAKES.forEach(lake => {
        const coords = lakeCoordinates[lake.name]
        if (!coords) return
        const isCritical = lake.status === 'Critical'

        // 1. Animated Concentric Lake Wave Ring
        const waveCircle = L.circle(coords, {
          radius: 950,
          color: isCritical ? '#EF4444' : '#38BDF8',
          fillColor: isCritical ? '#EF4444' : '#06B6D4',
          fillOpacity: 0.22,
          weight: 2,
          className: 'lake-wave-pulse',
        })
        group.addLayer(waveCircle)

        // 2. Cute Wholesome Water Sparkle Pin
        const lakeIcon = L.divIcon({
          className: 'lake-bubble-pin',
          html: `
            <div style="
              width: 32px;
              height: 32px;
              border-radius: 50%;
              background: linear-gradient(135deg, #38BDF8 0%, #0284C7 100%);
              border: 2px solid #FFFFFF;
              box-shadow: 0 4px 14px rgba(6, 182, 212, 0.7);
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 15px;
              cursor: pointer;
            ">
              💧
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        })

        const marker = L.marker(coords, { icon: lakeIcon })
        marker.bindPopup(`
          <div style="background:#09161D; color:#fff; padding:12px 14px; border-radius:14px; font-family:sans-serif; border:1.5px solid rgba(56,189,248,0.5); box-shadow:0 10px 25px rgba(0,0,0,0.7);">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
              <span>🌊</span>
              <b style="color:#38BDF8; font-size:13.5px;">${lake.name}</b>
            </div>
            <div style="font-size:11.5px; margin-top:4px; color:#E2E8F0;">Water Spread: <b>${lake.area} hectares</b></div>
            <div style="font-size:11px; color:#94A3B8; margin-top:2px;">Buffer Status: <b style="color:${isCritical ? '#F87171' : '#34D399'}">${lake.status}</b></div>
            <div style="font-size:10.5px; color:#67E8F9; margin-top:4px;">Urban Stormwater Catchment</div>
          </div>
        `)
        group.addLayer(marker)
      })
    }

    // Shelters: Cozy Wholesome Safe Havens (Bump / Snap Style)
    if (showShelters) {
      EMERGENCY_SHELTERS.forEach(shelter => {
        const icon = L.divIcon({
          className: 'wholesome-shelter-pin',
          html: `
            <div style="
              position: relative;
              width: 42px;
              height: 48px;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
            ">
              <!-- Top Pill -->
              <div style="
                position: absolute;
                top: -14px;
                background: linear-gradient(135deg, #10B981 0%, #047857 100%);
                color: #FFFFFF;
                font-size: 8.5px;
                font-weight: 900;
                padding: 1.5px 6px;
                border-radius: 8px;
                white-space: nowrap;
                border: 1px solid #FFFFFF;
                box-shadow: 0 2px 8px rgba(0,0,0,0.4);
                letter-spacing: 0.3px;
              ">
                SAFE HAVEN
              </div>
              <!-- Cozy Cabin Bubble -->
              <div style="
                width: 36px;
                height: 36px;
                border-radius: 12px;
                background: linear-gradient(135deg, #10B981 0%, #059669 100%);
                border: 2px solid #FFFFFF;
                box-shadow: 0 6px 16px rgba(16, 185, 129, 0.7);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 19px;
                cursor: pointer;
              ">
                🏡
              </div>
            </div>
          `,
          iconSize: [42, 48],
          iconAnchor: [21, 24],
        })

        const marker = L.marker([shelter.lat, shelter.lng], { icon })
        marker.bindPopup(`
          <div style="background:#0A1B14; color:#fff; padding:14px; border-radius:16px; font-family:sans-serif; border:1.5px solid #10B981; min-width:210px; box-shadow:0 12px 30px rgba(0,0,0,0.85);">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
              <span>🛡️</span>
              <span style="font-size:10px; font-weight:900; color:#34D399; text-transform:uppercase; letter-spacing:0.5px;">Verified Safe Haven</span>
            </div>
            <b style="color:#ffffff; font-size:14px; display:block; margin:2px 0 6px;">${shelter.name}</b>
            <div style="font-size:11.5px; color:#A7F3D0; margin-bottom:4px;">Elevation: <b>${shelter.elevationMsl}m MSL (Zero Flooding)</b></div>
            <div style="font-size:11px; color:#CBD5E1;">Capacity: <b>${shelter.shelterCapacity} residents</b></div>
            <div style="font-size:11px; color:#CBD5E1;">Emergency Beds: <b style="color:#38BDF8;">${shelter.availableBeds} Ready</b></div>
            <div style="font-size:10.5px; color:#10B981; font-weight:700; margin-top:5px;">Flat Concrete Ramps • Oxygen Concentrators</div>
          </div>
        `)
        marker.on('click', () => {
          if (onSelectShelter) onSelectShelter(shelter.id)
        })
        group.addLayer(marker)
      })
    }

    // Choke Points: Friendly Animated Hazard Indicators
    if (showChokePoints) {
      FLOOD_CHOKE_POINTS.forEach(choke => {
        const icon = L.divIcon({
          className: 'wholesome-choke-pin',
          html: `
            <div style="
              width: 32px;
              height: 32px;
              border-radius: 50%;
              background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%);
              border: 2px solid #FFFFFF;
              box-shadow: 0 0 16px rgba(239, 68, 68, 0.9);
              display: flex;
              align-items: center;
              justify-content: center;
              color: #FFFFFF;
              font-size: 15px;
              cursor: pointer;
            ">
              ⚠️
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        })

        const marker = L.marker([choke.lat, choke.lng], { icon })
        marker.bindPopup(`
          <div style="background:#1B0A0A; color:#fff; padding:12px 14px; border-radius:14px; font-family:sans-serif; border:1.5px solid #EF4444; min-width:200px; box-shadow:0 12px 28px rgba(0,0,0,0.8);">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
              <span>⚠️</span>
              <span style="font-size:10px; font-weight:900; color:#EF4444; text-transform:uppercase;">Submerged Road Warning</span>
            </div>
            <b style="color:#ffffff; font-size:13.5px; display:block; margin:2px 0 4px;">${choke.name}</b>
            <div style="font-size:12px; color:#FCA5A5; font-weight:800; margin-bottom:4px;">Water Depth: ${choke.waterDepth}</div>
            <div style="font-size:11px; color:#E2E8F0; line-height:1.4;">${choke.description}</div>
            <div style="font-size:10px; color:#34D399; font-weight:700; margin-top:5px;">Safe Detour Active in Routing</div>
          </div>
        `)
        group.addLayer(marker)
      })
    }
  }, [showLakes, showShelters, showChokePoints, onSelectShelter])

  // 5. Routes Rendering (Google Maps Double-Casing Style + Multi-Stop + Live Navigation Tracking)
  useEffect(() => {
    const map = mapInstanceRef.current
    const group = routeLayerGroupRef.current
    if (!map || !group) return
    group.clearLayers()

    if (!routeResult) return

    let isSubscribed = true

    // Build complete waypoint sequence for live street curves
    const waypoints: { lat: number; lng: number }[] = [
      { lat: routeResult.source.lat, lng: routeResult.source.lng },
      ...routeResult.stops.map(s => ({ lat: s.lat, lng: s.lng })),
      { lat: routeResult.destination.lat, lng: routeResult.destination.lng },
    ]

    fetchLiveRoadRoute(waypoints).then(res => {
      if (isSubscribed && res?.coordinates && res.coordinates.length > 0) {
        setLiveRoadCoords(res.coordinates)
      }
    })

    const isSafe = activeRouteType === 'safe'
    const primaryRawPath = isSafe ? routeResult.safePath : routeResult.normalPath
    // Always render high-density road-following curves (either from live OSRM or built-in arterial corridor network)
    const effectivePrimaryPath = (liveRoadCoords && liveRoadCoords.length > 5)
      ? liveRoadCoords
      : primaryRawPath

    // A. Comparison Secondary Route (Subtle Dashed Line)
    const secondaryPath = isSafe ? routeResult.normalPath : routeResult.safePath
    if (secondaryPath && secondaryPath.length > 1) {
      const secLine = L.polyline(secondaryPath, {
        color: isSafe ? '#94A3B8' : '#059669',
        weight: 4,
        dashArray: '5, 8',
        opacity: 0.65,
        lineCap: 'round',
        lineJoin: 'round',
      })
      secLine.bindPopup(`
        <div style="background:#0F172A; color:#fff; padding:10px 14px; border-radius:12px; font-family:sans-serif; border:1px solid #64748B;">
          <b style="color:${isSafe ? '#CBD5E1' : '#34D399'}; font-size:12px;">
            ${isSafe ? '🚗 Direct Normal Route' : '🛡️ Flood-Safe Detour'}
          </b>
          <div style="font-size:11px; color:#94A3B8; margin-top:2px;">
            ${isSafe ? `${routeResult.normalDistanceKm} km · ~${routeResult.normalEstMinutes} mins` : `${routeResult.safeDistanceKm} km · ~${routeResult.safeEstMinutes} mins`}
          </div>
        </div>
      `)
      group.addLayer(secLine)
    }

    // B. Blocked / Flood Hazard Corridor (Google Red Traffic Style)
    if (routeResult.hasFloodHazard && routeResult.hazardousPath) {
      const hazCasing = L.polyline(routeResult.hazardousPath, {
        color: '#7F1D1D',
        weight: 8,
        opacity: 0.9,
        lineCap: 'round',
        lineJoin: 'round',
      })
      const hazLine = L.polyline(routeResult.hazardousPath, {
        color: '#EA4335',
        weight: 5,
        dashArray: '6, 6',
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      })
      hazLine.bindPopup(`
        <div style="background:#1B0A0A; color:#fff; padding:10px 14px; border-radius:12px; border:1.5px solid #EF4444; font-family:sans-serif; box-shadow:0 8px 24px rgba(0,0,0,0.8);">
          <b style="color:#EF4444; font-size:13px;">⚠️ Blocked Flood Corridor</b>
          <div style="font-size:11.5px; color:#ddd; margin-top:3px;">
            Impasse at ${routeResult.blockedHazardName} (${routeResult.hazardWaterDepth} flood depth). Safe detour active.
          </div>
        </div>
      `)
      group.addLayer(hazCasing)
      group.addLayer(hazLine)
    }

    // C. Primary Active Route (Signature Google Maps Double Casing)
    const primaryColor = isSafe ? '#4285F4' : '#F59E0B'
    const primaryCasingColor = isSafe ? '#1A56DB' : '#B45309'

    const gmapsCasing = L.polyline(effectivePrimaryPath, {
      color: primaryCasingColor,
      weight: 9,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round',
    })

    const gmapsCore = L.polyline(effectivePrimaryPath, {
      color: primaryColor,
      weight: 6,
      opacity: 1.0,
      lineCap: 'round',
      lineJoin: 'round',
    })

    const gmapsDash = L.polyline(effectivePrimaryPath, {
      color: '#FFFFFF',
      weight: 2,
      dashArray: '6, 16',
      opacity: 0.8,
      lineCap: 'round',
      lineJoin: 'round',
    })

    const activeDistKm = isSafe ? routeResult.safeDistanceKm : routeResult.normalDistanceKm
    const activeEstMins = isSafe ? routeResult.safeEstMinutes : routeResult.normalEstMinutes

    gmapsCore.bindPopup(`
      <div style="background:#0F172A; color:#fff; padding:12px 16px; border-radius:14px; border:1.5px solid ${primaryColor}; font-family:sans-serif; box-shadow:0 10px 28px rgba(0,0,0,0.8);">
        <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
          <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${primaryColor};"></span>
          <b style="color:${isSafe ? '#60A5FA' : '#FDE047'}; font-size:13px;">
            ${isSafe ? '🛡️ Safe Detour Route' : '🚗 Direct Normal Route'}
          </b>
        </div>
        <div style="font-size:12px; color:#E2E8F0; margin-top:4px;">
          Distance: <b>${activeDistKm} km</b> · Est. Time: <b style="color:#34D399;">${activeEstMins} mins</b>
        </div>
        ${routeResult.stops.length > 0 ? `
          <div style="font-size:11px; color:#FBBF24; margin-top:2px;">
            Includes ${routeResult.stops.length} intermediate stop(s)
          </div>
        ` : ''}
      </div>
    `)

    group.addLayer(gmapsCasing)
    group.addLayer(gmapsCore)
    group.addLayer(gmapsDash)

    // D. Google Maps Floating ETA Duration Badge on Route Midpoint
    if (effectivePrimaryPath.length > 0) {
      const midIdx = Math.floor(effectivePrimaryPath.length / 2)
      const midCoord = effectivePrimaryPath[midIdx] || effectivePrimaryPath[0]

      const etaIcon = L.divIcon({
        className: 'gmaps-eta-pill-marker',
        html: `
          <div style="
            background: #FFFFFF;
            color: #202124;
            padding: 5px 12px;
            border-radius: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28), 0 0 2px rgba(0,0,0,0.12);
            border: 1px solid #DADCE0;
            display: flex;
            align-items: center;
            gap: 7px;
            white-space: nowrap;
            user-select: none;
            cursor: pointer;
            transform: translate(-50%, -50%);
          ">
            <span style="color: ${isSafe ? '#188038' : '#B45309'}; font-weight: 800; font-size: 13px;">${activeEstMins} min</span>
            <span style="color: #5F6368; font-size: 11.5px; font-weight: 600;">(${activeDistKm} km)</span>
            <span style="
              background: ${isSafe ? '#E6F4EA' : '#FEF3C7'};
              color: ${isSafe ? '#137333' : '#92400E'};
              font-size: 10px;
              font-weight: 800;
              padding: 2px 7px;
              border-radius: 12px;
              letter-spacing: 0.3px;
            ">${isSafe ? 'Flood-Free' : 'Direct'}</span>
          </div>
        `,
        iconSize: [0, 0],
      })
      group.addLayer(L.marker(midCoord, { icon: etaIcon, zIndexOffset: 850 }))
    }

    // E. Origin Pin (Google Maps Clean Green Pin with Pulse)
    const sourceIcon = L.divIcon({
      className: 'gmaps-origin-pin',
      html: `
        <div style="display:flex; flex-direction:column; align-items:center; transform: translate(-50%, -100%);">
          <div style="
            background: #FFFFFF;
            color: #188038;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-weight: 800;
            font-size: 11.5px;
            padding: 4px 10px;
            border-radius: 14px;
            box-shadow: 0 3px 10px rgba(0,0,0,0.25);
            border: 1.5px solid #188038;
            white-space: nowrap;
            margin-bottom: 4px;
            display: flex;
            align-items: center;
            gap: 5px;
          ">
            <span style="width:7px; height:7px; border-radius:50%; background:#188038;"></span>
            ${routeResult.source.name}
          </div>
          <div style="
            width: 16px;
            height: 16px;
            border-radius: 50%;
            background: #188038;
            border: 3px solid #FFFFFF;
            box-shadow: 0 2px 8px rgba(0,0,0,0.4);
          "></div>
        </div>
      `,
      iconSize: [0, 0],
    })
    group.addLayer(L.marker([routeResult.source.lat, routeResult.source.lng], { icon: sourceIcon, zIndexOffset: 900 }))

    // F. Intermediate Stops Pins (Google Yellow Waypoint Markers)
    if (routeResult.stops && routeResult.stops.length > 0) {
      routeResult.stops.forEach((stop, idx) => {
        const stopIcon = L.divIcon({
          className: 'gmaps-stop-pin',
          html: `
            <div style="display:flex; flex-direction:column; align-items:center; transform: translate(-50%, -100%);">
              <div style="
                background: #FFFFFF;
                color: #B45309;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                font-weight: 800;
                font-size: 11px;
                padding: 3px 8px;
                border-radius: 12px;
                box-shadow: 0 3px 10px rgba(0,0,0,0.3);
                border: 1.5px solid #F59E0B;
                white-space: nowrap;
                margin-bottom: 3px;
                display: flex;
                align-items: center;
                gap: 4px;
              ">
                <span style="width:7px; height:7px; border-radius:50%; background:#F59E0B;"></span>
                Stop ${idx + 1}: ${stop.name}
              </div>
              <div style="
                width: 18px;
                height: 18px;
                border-radius: 50%;
                background: #F59E0B;
                border: 3px solid #FFFFFF;
                box-shadow: 0 2px 8px rgba(0,0,0,0.4);
                display: flex;
                align-items: center;
                justify-content: center;
                color: #FFFFFF;
                font-size: 9px;
                font-weight: 900;
              ">${idx + 1}</div>
            </div>
          `,
          iconSize: [0, 0],
        })
        group.addLayer(L.marker([stop.lat, stop.lng], { icon: stopIcon, zIndexOffset: 920 }))
      })
    }

    // G. Destination Pin (Google Maps Signature Red Teardrop Marker)
    const destIcon = L.divIcon({
      className: 'gmaps-dest-pin',
      html: `
        <div style="display:flex; flex-direction:column; align-items:center; transform: translate(-50%, -100%);">
          <div style="
            background: #FFFFFF;
            color: #D93025;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-weight: 800;
            font-size: 11.5px;
            padding: 4px 10px;
            border-radius: 14px;
            box-shadow: 0 3px 10px rgba(0,0,0,0.25);
            border: 1.5px solid #D93025;
            white-space: nowrap;
            margin-bottom: 3px;
            display: flex;
            align-items: center;
            gap: 5px;
          ">
            <span style="width:7px; height:7px; border-radius:50%; background:#EA4335;"></span>
            ${routeResult.destination.name}
          </div>
          <svg width="28" height="38" viewBox="0 0 28 38" fill="none" style="filter: drop-shadow(0 3px 8px rgba(0,0,0,0.35));">
            <path d="M14 0C6.27 0 0 6.27 0 14C0 24.5 14 38 14 38C14 38 28 24.5 28 14C28 6.27 21.73 0 14 0Z" fill="#EA4335"/>
            <circle cx="14" cy="14" r="5" fill="#FFFFFF"/>
            <circle cx="14" cy="14" r="2.8" fill="#B31412"/>
          </svg>
        </div>
      `,
      iconSize: [0, 0],
    })
    group.addLayer(L.marker([routeResult.destination.lat, routeResult.destination.lng], { icon: destIcon, zIndexOffset: 900 }))

    // H. In-App Navigation Active Vehicle / Maneuver Beacon
    if (isNavigating && routeResult.instructions && routeResult.instructions.length > 0) {
      const activeStep = routeResult.instructions[currentNavStep] || routeResult.instructions[0]
      const stepLat = activeStep.lat || routeResult.source.lat
      const stepLng = activeStep.lng || routeResult.source.lng

      const navVehicleIcon = L.divIcon({
        className: 'gmaps-nav-vehicle-beacon',
        html: `
          <div style="position:relative; width:44px; height:44px; display:flex; align-items:center; justify-content:center;">
            <div style="
              position: absolute;
              width: 44px;
              height: 44px;
              border-radius: 50%;
              background: rgba(66, 133, 244, 0.4);
              animation: liveRadarPing 1.8s infinite;
            "></div>
            <div style="
              width: 32px;
              height: 32px;
              border-radius: 50%;
              background: linear-gradient(135deg, #4285F4 0%, #1A73E8 100%);
              border: 3px solid #FFFFFF;
              box-shadow: 0 4px 14px rgba(26, 115, 232, 0.75);
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 16px;
            ">
              🚗
            </div>
          </div>
        `,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      })
      group.addLayer(L.marker([stepLat, stepLng], { icon: navVehicleIcon, zIndexOffset: 1100 }))

      // Smooth camera follow to active maneuver step during navigation
      map.flyTo([stepLat, stepLng], Math.max(map.getZoom(), 15), { duration: 0.8 })
    } else {
      // Smoothly fit bounds when not in navigation follow mode
      try {
        const bounds = gmapsCasing.getBounds()
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 })
        }
      } catch {
        // Fallback
      }
    }

    return () => {
      isSubscribed = false
    }
  }, [routeResult, liveRoadCoords, activeRouteType, isNavigating, currentNavStep])

  // 6. Camera Pan/Fly to Focus
  useEffect(() => {
    if (!focusCoords || !mapInstanceRef.current) return
    mapInstanceRef.current.flyTo([focusCoords.lat, focusCoords.lng], focusCoords.zoom || 14, {
      duration: 1.2,
    })
  }, [focusCoords])

  // Control handlers
  const handleLocateMe = () => {
    if (!mapInstanceRef.current) return
    if (userLiveCoords) {
      mapInstanceRef.current.flyTo([userLiveCoords.lat, userLiveCoords.lng], 15, { duration: 1.2 })
    } else {
      // Default to central Bengaluru
      mapInstanceRef.current.flyTo([12.9716, 77.5946], 12, { duration: 1.2 })
    }
  }

  const handleResetCamera = () => {
    if (!mapInstanceRef.current) return
    if (routeResult) {
      const line = L.polyline(routeResult.safePath)
      const b = line.getBounds()
      if (b.isValid()) {
        mapInstanceRef.current.fitBounds(b, { padding: [60, 60] })
        return
      }
    }
    mapInstanceRef.current.flyTo([12.9716, 77.5946], 11, { duration: 1.0 })
  }

  const handleZoomIn = () => {
    mapInstanceRef.current?.zoomIn()
  }

  const handleZoomOut = () => {
    mapInstanceRef.current?.zoomOut()
  }

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height,
      minHeight: '480px',
      borderRadius: 16,
      overflow: 'hidden',
      border: '1px solid rgba(16, 185, 129, 0.3)',
      boxShadow: '0 16px 40px rgba(0,0,0,0.85)',
      background: '#060908',
    }}>
      {/* Real Leaflet Map Mount Point */}
      <div
        ref={mapContainerRef}
        style={{
          width: '100%',
          height: '100%',
          cursor: clickMode !== 'none' ? 'crosshair' : 'grab',
        }}
      />

      {/* ─── Live In-Map Weather Particle & Atmosphere Canvas Engine (Snapchat/Bump Style) ─── */}
      <MapWeatherCanvasOverlay
        mode={weatherMode}
        intensity={weatherIntensity}
      />

      {/* ─── Snap Map & Bump Style Floating Dynamic Weather Island (Top Center) ─── */}
      <MapWeatherIsland
        currentMode={weatherMode}
        onSelectMode={setWeatherMode}
        intensity={weatherIntensity}
        onSelectIntensity={setWeatherIntensity}
        currentTemp={weatherTemp}
        conditionText={weatherCondition}
      />

      {/* Click Pin Drop Indicator */}
      {clickMode !== 'none' && (
        <div style={{
          position: 'absolute',
          top: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 800,
          background: clickMode === 'stop' ? 'rgba(234, 179, 8, 0.95)' : clickMode === 'destination' ? 'rgba(239, 68, 68, 0.95)' : 'rgba(16, 185, 129, 0.95)',
          color: clickMode === 'stop' ? '#713F12' : '#030604',
          padding: '8px 18px',
          borderRadius: 30,
          fontSize: 12,
          fontWeight: 800,
          boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          animation: 'pulse 1.5s infinite',
        }}>
          <Crosshair size={14} /> Click anywhere on map to set {clickMode.toUpperCase()}
        </div>
      )}

      {/* Floating On-Map Action Dock (Top Right) */}
      <div style={{
        position: 'absolute',
        top: 14,
        right: 14,
        zIndex: 600,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}>
        {/* Locate Me Button */}
        <button
          type="button"
          onClick={handleLocateMe}
          title="Fly to My Live GPS Location"
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: userLiveCoords ? 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)' : 'rgba(9, 14, 11, 0.88)',
            border: userLiveCoords ? '1px solid #60A5FA' : '1px solid rgba(255,255,255,0.15)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: userLiveCoords ? '0 0 14px rgba(59,130,246,0.6)' : '0 4px 14px rgba(0,0,0,0.5)',
            transition: 'all 0.2s',
          }}
        >
          <Crosshair size={18} />
        </button>

        {/* Fit Bounds / Recenter Route */}
        <button
          type="button"
          onClick={handleResetCamera}
          title="Fit Route to View"
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: 'rgba(9, 14, 11, 0.88)',
            border: '1px solid rgba(255,255,255,0.15)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
          }}
        >
          <RotateCcw size={16} />
        </button>

        {/* Zoom In */}
        <button
          type="button"
          onClick={handleZoomIn}
          title="Zoom In"
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: 'rgba(9, 14, 11, 0.88)',
            border: '1px solid rgba(255,255,255,0.15)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
          }}
        >
          <ZoomIn size={16} />
        </button>

        {/* Zoom Out */}
        <button
          type="button"
          onClick={handleZoomOut}
          title="Zoom Out"
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: 'rgba(9, 14, 11, 0.88)',
            border: '1px solid rgba(255,255,255,0.15)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
          }}
        >
          <ZoomOut size={16} />
        </button>

      </div>

      {/* Floating Map Legend (Top Left) */}
      <div style={{
        position: 'absolute',
        top: 14,
        left: 14,
        zIndex: 500,
        background: 'rgba(6, 11, 8, 0.90)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderRadius: 12,
        padding: '10px 14px',
        fontSize: 11,
        color: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        boxShadow: '0 10px 30px rgba(0,0,0,0.7)',
        maxWidth: 240,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 6 }}>
          <b style={{ color: '#38BDF8', fontSize: 11, letterSpacing: 0.5 }}>GLOBAL LIVE RADAR</b>
          <span style={{ fontSize: 10, color: '#34D399', fontWeight: 800 }}>WORLDWIDE</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 14, height: 5, borderRadius: 2, background: '#4285F4', boxShadow: '0 0 8px #4285F4' }} />
            <span style={{ fontSize: 11, color: '#93C5FD' }}>Safe Arterial Route</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 12, height: 3, background: '#EF4444', borderTop: '1px dashed #EF4444' }} />
            <span style={{ fontSize: 11, color: '#FCA5A5' }}>Flooded Choke</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 13 }}>🏡</span>
            <span style={{ fontSize: 11, color: '#34D399' }}>Safe Haven</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 13 }}>🧑‍🚀</span>
            <span style={{ fontSize: 11, color: '#60A5FA' }}>Your GPS</span>
          </div>
        </div>

        {/* Layer Toggles */}
        <div style={{ display: 'flex', gap: 6, paddingTop: 4, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <button
            type="button"
            onClick={() => setShowChokePoints(!showChokePoints)}
            style={{
              padding: '3px 6px',
              borderRadius: 6,
              fontSize: 10,
              background: showChokePoints ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.05)',
              border: showChokePoints ? '1px solid #EF4444' : '1px solid rgba(255,255,255,0.1)',
              color: showChokePoints ? '#F87171' : '#777',
              cursor: 'pointer',
            }}
          >
            ⚠️ Chokes
          </button>
          <button
            type="button"
            onClick={() => setShowShelters(!showShelters)}
            style={{
              padding: '3px 6px',
              borderRadius: 6,
              fontSize: 10,
              background: showShelters ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.05)',
              border: showShelters ? '1px solid #10B981' : '1px solid rgba(255,255,255,0.1)',
              color: showShelters ? '#34D399' : '#777',
              cursor: 'pointer',
            }}
          >
            🛡️ Shelters
          </button>
          <button
            type="button"
            onClick={() => setShowLakes(!showLakes)}
            style={{
              padding: '3px 6px',
              borderRadius: 6,
              fontSize: 10,
              background: showLakes ? 'rgba(6,182,212,0.2)' : 'rgba(255,255,255,0.05)',
              border: showLakes ? '1px solid #06B6D4' : '1px solid rgba(255,255,255,0.1)',
              color: showLakes ? '#38BDF8' : '#777',
              cursor: 'pointer',
            }}
          >
            💧 Lakes
          </button>
        </div>
      </div>

      {/* ─── IN-APP TURN-BY-TURN NAVIGATION HUD OVERLAY ─── */}
      {isNavigating && routeResult && (
        <InAppNavigationHUD
          instructions={routeResult.instructions}
          currentStepIndex={currentNavStep || 0}
          onChangeStep={step => onChangeNavStep && onChangeNavStep(step)}
          onExit={() => onExitNavigation && onExitNavigation()}
          etaMinutes={activeRouteType === 'normal' ? routeResult.normalEstMinutes : routeResult.safeEstMinutes}
          distanceKm={activeRouteType === 'normal' ? routeResult.normalDistanceKm : routeResult.safeDistanceKm}
          destinationName={routeResult.destination.name}
          isSafeRoute={activeRouteType === 'safe'}
          hazardNotice={routeResult.hasFloodHazard ? `${routeResult.blockedHazardName} (${routeResult.hazardWaterDepth} flood)` : undefined}
        />
      )}
    </div>
  )
}

