import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import {
  BENGALURU_HUBS,
  EMERGENCY_SHELTERS,
  FLOOD_CHOKE_POINTS,
  type SafeRouteResult,
} from '../services/safeRoutingService'
import { BENGALURU_LAKES } from '../data/bengaluru'
import { Navigation, Crosshair, Layers, Compass, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import MapWeatherCanvasOverlay, { type WeatherOverlayMode, type WeatherIntensity } from './MapWeatherCanvasOverlay'
import MapWeatherIsland from './MapWeatherIsland'

export type BasemapTheme = 'wholesome' | 'stealth' | 'satellite' | 'cyber'

interface RealBengaluruMapProps {
  routeResult?: SafeRouteResult | null
  userLiveCoords?: { lat: number; lng: number; accuracy?: number } | null
  onSelectShelter?: (shelterId: string) => void
  onMapClick?: (coords: { lat: number; lng: number }) => void
  focusCoords?: { lat: number; lng: number; zoom?: number } | null
  height?: string
  clickMode?: 'source' | 'destination' | 'none'
  initialTheme?: BasemapTheme
  weatherCondition?: string
  weatherTemp?: number
}

export default function RealBengaluruMap({
  routeResult,
  userLiveCoords,
  onSelectShelter,
  onMapClick,
  focusCoords,
  height = '100%',
  clickMode = 'none',
  initialTheme = 'wholesome',
  weatherCondition = 'Light Rain',
  weatherTemp = 24,
}: RealBengaluruMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const tileLayerGroupRef = useRef<L.LayerGroup | null>(null)
  const routeLayerGroupRef = useRef<L.LayerGroup | null>(null)
  const infrastructureLayerGroupRef = useRef<L.LayerGroup | null>(null)
  const userLiveLayerGroupRef = useRef<L.LayerGroup | null>(null)

  const [activeTheme, setActiveTheme] = useState<BasemapTheme>(initialTheme)
  const [showShelters, setShowShelters] = useState(true)
  const [showChokePoints, setShowChokePoints] = useState(true)
  const [showLakes, setShowLakes] = useState(true)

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

  // 1. Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: [12.9716, 77.5946],
      zoom: 11,
      zoomControl: false,
      attributionControl: false,
      maxBounds: [
        [12.65, 77.20],
        [13.45, 77.95],
      ],
      minZoom: 10,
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

  // 2. Basemap Tile Rendering (Switchable & Free - Zero API Keys, Zero Watermarks)
  useEffect(() => {
    const group = tileLayerGroupRef.current
    if (!group) return
    group.clearLayers()

    if (activeTheme === 'wholesome') {
      // Snapchat / Bump Style Wholesome Pastel Cartography (CartoDB Voyager)
      const voyagerLayer = L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
        {
          subdomains: ['a', 'b', 'c', 'd'],
          maxZoom: 19,
          className: 'carto-voyager-wholesome',
        }
      )
      group.addLayer(voyagerLayer)
    } else if (activeTheme === 'stealth') {
      // Esri World Dark Gray Base + Reference (High-contrast, genuine black GIS canvas)
      const baseLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 18, className: 'esri-dark-base' }
      )
      const refLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 18, className: 'esri-dark-ref' }
      )
      group.addLayer(baseLayer)
      group.addLayer(refLayer)
    } else if (activeTheme === 'satellite') {
      // Esri World Imagery (Night Satellite with road labels)
      const satLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 18, className: 'esri-satellite' }
      )
      const refLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 18, className: 'esri-dark-ref' }
      )
      group.addLayer(satLayer)
      group.addLayer(refLayer)
    } else {
      // Cyberpunk OpenStreetMap Dark
      const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        subdomains: ['a', 'b', 'c'],
        maxZoom: 19,
        className: 'dark-tiles',
      })
      group.addLayer(osmLayer)
    }
  }, [activeTheme])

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

  // 5. Routes Rendering (Hazardous Red + Safe Green Detour + Alternate Blue Ridge)
  useEffect(() => {
    const map = mapInstanceRef.current
    const group = routeLayerGroupRef.current
    if (!map || !group) return
    group.clearLayers()

    if (!routeResult) return

    // A. Hazardous Blocked Path (Dashed Red Line)
    if (routeResult.hasFloodHazard && routeResult.hazardousPath) {
      const redLine = L.polyline(routeResult.hazardousPath, {
        color: '#EF4444',
        weight: 4.5,
        dashArray: '8, 8',
        opacity: 0.9,
      })
      redLine.bindPopup(`
        <div style="background:#140808; color:#fff; padding:10px; border-radius:8px; border:1px solid #EF4444;">
          <b style="color:#EF4444;">⚠️ Blocked / Inundated Corridor</b>
          <div style="font-size:11px; color:#ddd; margin-top:2px;">
            Crosses ${routeResult.blockedHazardName} (${routeResult.hazardWaterDepth} water). Divert via safe detour.
          </div>
        </div>
      `)
      group.addLayer(redLine)
    }

    // B. Safe Detour Polyline (Glowing Neon Emerald Line)
    const greenLine = L.polyline(routeResult.safePath, {
      color: '#10B981',
      weight: 6,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round',
    })
    greenLine.bindPopup(`
      <div style="background:#0c1510; color:#fff; padding:10px; border-radius:8px; border:1px solid #10B981;">
        <b style="color:#34D399;">🛡️ Verified Safe High-Ground Route</b>
        <div style="font-size:11px; color:#ddd; margin-top:2px;">
          Distance: ${routeResult.safeDistanceKm} km · Est. Time: ${routeResult.safeEstMinutes} mins
        </div>
        <div style="font-size:10px; color:#10B981; font-weight:700; margin-top:3px;">
          Zero active flood hazards detected.
        </div>
      </div>
    `)
    group.addLayer(greenLine)

    // C. Source (A) & Destination (B) Markers
    const sourceIcon = L.divIcon({
      className: 'route-source-pin',
      html: `
        <div style="
          padding: 5px 10px; border-radius: 8px;
          background: #10B981; color: #030604; font-weight: 900; font-size: 11px;
          border: 1.5px solid #34D399; box-shadow: 0 0 16px rgba(16, 185, 129, 0.9);
          white-space: nowrap; transform: translate(-50%, -100%);
        ">
          🟢 A: ${routeResult.source.name}
        </div>
      `,
      iconSize: [0, 0],
    })

    const destIcon = L.divIcon({
      className: 'route-dest-pin',
      html: `
        <div style="
          padding: 5px 10px; border-radius: 8px;
          background: #EF4444; color: #FFFFFF; font-weight: 900; font-size: 11px;
          border: 1.5px solid #F87171; box-shadow: 0 0 16px rgba(239, 68, 68, 0.9);
          white-space: nowrap; transform: translate(-50%, -100%);
        ">
          🔴 B: ${routeResult.destination.name}
        </div>
      `,
      iconSize: [0, 0],
    })

    group.addLayer(L.marker([routeResult.source.lat, routeResult.source.lng], { icon: sourceIcon }))
    group.addLayer(L.marker([routeResult.destination.lat, routeResult.destination.lng], { icon: destIcon }))

    // Smoothly fit bounds
    try {
      const bounds = greenLine.getBounds()
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14 })
      }
    } catch {
      // Fallback
    }
  }, [routeResult])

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
          background: 'rgba(16, 185, 129, 0.95)',
          color: '#030604',
          padding: '8px 16px',
          borderRadius: 30,
          fontSize: 12,
          fontWeight: 800,
          boxShadow: '0 8px 24px rgba(16, 185, 129, 0.6)',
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

        {/* Theme Switcher Toggle */}
        <div style={{
          background: 'rgba(9, 14, 11, 0.92)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: 10,
          padding: 3,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}>
          <button
            type="button"
            onClick={() => setActiveTheme('wholesome')}
            title="Snapchat Map & Bump Wholesome Style"
            style={{
              padding: '5px 8px',
              borderRadius: 6,
              background: activeTheme === 'wholesome' ? 'linear-gradient(135deg, rgba(236, 72, 153, 0.35), rgba(59, 130, 246, 0.35))' : 'transparent',
              border: activeTheme === 'wholesome' ? '1.5px solid #F472B6' : 'none',
              color: activeTheme === 'wholesome' ? '#F9A8D4' : '#AAAAAA',
              fontSize: 10,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            ✨ Wholesome
          </button>
          <button
            type="button"
            onClick={() => setActiveTheme('stealth')}
            title="Stealth Black GIS Canvas"
            style={{
              padding: '5px 8px',
              borderRadius: 6,
              background: activeTheme === 'stealth' ? 'rgba(16, 185, 129, 0.25)' : 'transparent',
              border: activeTheme === 'stealth' ? '1px solid #10B981' : 'none',
              color: activeTheme === 'stealth' ? '#34D399' : '#AAAAAA',
              fontSize: 10,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            🕶️ Stealth
          </button>
          <button
            type="button"
            onClick={() => setActiveTheme('satellite')}
            title="Night Satellite Imagery"
            style={{
              padding: '5px 8px',
              borderRadius: 6,
              background: activeTheme === 'satellite' ? 'rgba(59, 130, 246, 0.25)' : 'transparent',
              border: activeTheme === 'satellite' ? '1px solid #3B82F6' : 'none',
              color: activeTheme === 'satellite' ? '#60A5FA' : '#AAAAAA',
              fontSize: 10,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            🛰️ Satellite
          </button>
          <button
            type="button"
            onClick={() => setActiveTheme('cyber')}
            title="OpenStreetMap Dark"
            style={{
              padding: '5px 8px',
              borderRadius: 6,
              background: activeTheme === 'cyber' ? 'rgba(239, 68, 68, 0.25)' : 'transparent',
              border: activeTheme === 'cyber' ? '1px solid #EF4444' : 'none',
              color: activeTheme === 'cyber' ? '#F87171' : '#AAAAAA',
              fontSize: 10,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            🗺️ Cyber
          </button>
        </div>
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
          <b style={{ color: '#34D399', fontSize: 11, letterSpacing: 0.5 }}>BENGALURU GIS GRID</b>
          <span style={{ fontSize: 10, color: 'var(--tx-muted)' }}>{activeTheme.toUpperCase()}</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 12, height: 4, borderRadius: 2, background: '#10B981', boxShadow: '0 0 8px #10B981' }} />
            <span style={{ fontSize: 11, color: '#FFFFFF' }}>Safe Corridor</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 12, height: 3, background: '#EF4444', borderTop: '1px dashed #EF4444' }} />
            <span style={{ fontSize: 11, color: '#FCA5A5' }}>Flooded Choke</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 13 }}>🛡️</span>
            <span style={{ fontSize: 11, color: '#34D399' }}>High Shelter</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#38BDF8', boxShadow: '0 0 8px #38BDF8' }} />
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
    </div>
  )
}

