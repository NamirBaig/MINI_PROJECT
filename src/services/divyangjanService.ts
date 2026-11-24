/**
 * Divyangjan Lifeline Service
 * Tracks real-time activations of assistive emergency features, recording:
 * - Who used it (name, email, phone)
 * - Where they are (Live GPS coordinates, address, BBMP zone)
 * - When they used it (Timestamp in IST)
 * - For what purpose (Exact functionality and emergency situation explanation)
 * - Authority acknowledgment and dispatch state
 */

export interface DivyangjanLifelineEvent {
  id: string
  timestamp: string
  timeFormatted: string
  userName: string
  userEmail: string
  userPhone?: string
  functionalityUsed: string
  purpose: string
  latitude: number
  longitude: number
  address: string
  zone: string
  accuracy: number
  status: 'ACTIVE' | 'ACKNOWLEDGED'
  acknowledgedAt?: string
  acknowledgedBy?: string
  vulnerabilityType?: string
}

const STORAGE_KEY = 'safeground_divyangjan_activations'
const ACKNOWLEDGED_KEY = 'safeground_acknowledged_divyangjan'

const INITIAL_EVENTS: DivyangjanLifelineEvent[] = [
  {
    id: 'LL-2026-0841',
    timestamp: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
    timeFormatted: '6 mins ago • ' + new Date(Date.now() - 6 * 60 * 1000).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) + ' IST',
    userName: 'Rameshwaram K.',
    userEmail: 'ramesh.k@bengaluru.residence.in',
    userPhone: '+91 98450 12841',
    functionalityUsed: 'LifeBeacon™ Rooftop Siren & Optical Morse Strobe',
    purpose: 'Mobility-impaired resident in wheelchair stranded on ground floor due to 0.7m waterlogging near Kendriya Vihar. Signaling for NDRF inflatable rescue craft extraction.',
    latitude: 13.0991,
    longitude: 77.5913,
    address: 'Gate 2, Kendriya Vihar Complex, Ballari Road, Yelahanka',
    zone: 'Yelahanka',
    accuracy: 8,
    status: 'ACTIVE',
    vulnerabilityType: 'Locomotor / Wheelchair Dependent',
  },
  {
    id: 'LL-2026-0839',
    timestamp: new Date(Date.now() - 22 * 60 * 1000).toISOString(),
    timeFormatted: '22 mins ago • ' + new Date(Date.now() - 22 * 60 * 1000).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) + ' IST',
    userName: 'Deepa Narayanan',
    userEmail: 'deepa.n@bengaluru.residence.in',
    userPhone: '+91 94481 99234',
    functionalityUsed: 'Web Speech API Voice Navigation & Safe Corridor Spoken Bulletin',
    purpose: 'Visually impaired resident navigating high-ground evacuation path. Requesting real-time audible spoken guidance toward BBMP Ward 4 Community Relief Center.',
    latitude: 12.9716,
    longitude: 77.5946,
    address: 'Near Shanti Nagar Bus Station, Sampangi Rama Nagara, Central Belt',
    zone: 'South',
    accuracy: 12,
    status: 'ACTIVE',
    vulnerabilityType: 'Visually Impaired',
  },
]

export function getAllLifelineEvents(): DivyangjanLifelineEvent[] {
  if (typeof window === 'undefined') return INITIAL_EVENTS
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_EVENTS))
      return INITIAL_EVENTS
    }
    return JSON.parse(raw)
  } catch (e) {
    console.error('Failed to load Divyangjan lifeline events:', e)
    return INITIAL_EVENTS
  }
}

export function getAcknowledgedLifelineIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(ACKNOWLEDGED_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function getActiveLifelineEvents(): DivyangjanLifelineEvent[] {
  const all = getAllLifelineEvents()
  const ackIds = getAcknowledgedLifelineIds()
  return all.filter(e => e.status === 'ACTIVE' && !ackIds.includes(e.id))
}

export function recordLifelineActivation(params: {
  userName?: string
  userEmail?: string
  userPhone?: string
  functionalityUsed: string
  purpose: string
  latitude?: number
  longitude?: number
  address?: string
  zone?: string
  accuracy?: number
  vulnerabilityType?: string
}): DivyangjanLifelineEvent {
  const now = new Date()
  const timeFormatted = 'Just now • ' + now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) + ' IST'
  
  const newEvent: DivyangjanLifelineEvent = {
    id: `LL-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp: now.toISOString(),
    timeFormatted,
    userName: params.userName || 'Bengaluru Resident (Assistive User)',
    userEmail: params.userEmail || 'resident@bengaluru.in',
    userPhone: params.userPhone || '+91 98450 00112',
    functionalityUsed: params.functionalityUsed,
    purpose: params.purpose,
    latitude: params.latitude || 13.0991,
    longitude: params.longitude || 77.5913,
    address: params.address || 'Kendriya Vihar, Ballari Road, Yelahanka',
    zone: params.zone || 'Yelahanka',
    accuracy: params.accuracy || 10,
    status: 'ACTIVE',
    vulnerabilityType: params.vulnerabilityType || 'Divyangjan / Special Needs',
  }

  try {
    const existing = getAllLifelineEvents()
    const updated = [newEvent, ...existing]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('safeground-divyangjan-update', { detail: newEvent }))
  } catch (e) {
    console.error('Failed to save lifeline activation:', e)
  }

  return newEvent
}

export function acknowledgeLifelineEvent(id: string, authorityName: string = 'BBMP Incident Command'): void {
  try {
    // 1. Mark in permanent acknowledged IDs so it NEVER shows again for authorities
    const ackIds = getAcknowledgedLifelineIds()
    if (!ackIds.includes(id)) {
      ackIds.push(id)
      localStorage.setItem(ACKNOWLEDGED_KEY, JSON.stringify(ackIds))
    }

    // 2. Update status in event records
    const all = getAllLifelineEvents()
    const updated = all.map(event => {
      if (event.id === id) {
        return {
          ...event,
          status: 'ACKNOWLEDGED' as const,
          acknowledgedAt: new Date().toISOString(),
          acknowledgedBy: authorityName,
        }
      }
      return event
    })
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('safeground-divyangjan-update', { detail: { id, status: 'ACKNOWLEDGED' } }))
  } catch (e) {
    console.error('Failed to acknowledge lifeline event:', e)
  }
}

export function subscribeToLifelineEvents(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = () => callback()
  window.addEventListener('safeground-divyangjan-update', handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener('safeground-divyangjan-update', handler)
    window.removeEventListener('storage', handler)
  }
}

export function clearAllLifelineEvents(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(STORAGE_KEY)
  localStorage.removeItem(ACKNOWLEDGED_KEY)
  window.dispatchEvent(new CustomEvent('safeground-divyangjan-update'))
}
