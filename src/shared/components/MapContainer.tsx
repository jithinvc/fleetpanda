import { useEffect, useRef } from 'react'
import type { Marker, Polyline } from 'leaflet'
import type { Hub, LatLng, VehiclePosition } from '../types'
import { tileUrl } from './helpers'

interface MapProps {
  center: LatLng; zoom?: number
  vehicles?: VehiclePosition[]; hubs?: Hub[]
  driverLocation?: LatLng | null; destinationId?: string
  showRoute?: boolean; height?: string
  onVehicleClick?: (vehicleId: string) => void
  darkMode?: boolean
  driverNames?: Record<string, string>
}

// leaflet is loaded dynamically — storing the map instance + namespace together
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LeafletRef = { map: any; L: any } | null

export default function MapContainer({ center, zoom = 12, vehicles = [], hubs = [], driverLocation, destinationId, showRoute, height = '100%', onVehicleClick, darkMode, driverNames = {} }: MapProps) {
  const mapRef = useRef<LeafletRef>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const markersRef = useRef<Marker[]>([])
  const routeRef = useRef<Polyline | null>(null)

  // Intentionally runs once on mount — Leaflet maps must not be re-initialised.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    import('leaflet').then(L => {
      const map = L.default.map(containerRef.current!, { zoomControl: true, scrollWheelZoom: true })
      L.default.tileLayer(tileUrl(!!darkMode), { attribution: '© OpenStreetMap' }).addTo(map)
      map.setView([center.lat, center.lng], zoom)
      mapRef.current = { map, L: L.default }
    })
    return () => {
      if (mapRef.current?.map) { mapRef.current.map.remove(); mapRef.current = null }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!mapRef.current) return
    const { map, L } = mapRef.current
    markersRef.current.forEach(marker => map.removeLayer(marker))
    markersRef.current = []

    vehicles.forEach(vehicle => {
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:32px;height:32px;border-radius:50%;background:#1D9E75;border:3px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.3);cursor:pointer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M18 18H6V7l6-2 6 2v11z"/></svg>
        </div>`,
        iconSize: [32, 32], iconAnchor: [16, 16],
      })
      const marker = L.marker([vehicle.lat, vehicle.lng], { icon })
        .bindTooltip(`<b>${vehicle.vehicleId}</b><br/>Driver: ${driverNames[vehicle.driverId] ?? vehicle.driverId}`, { permanent: false })
      if (onVehicleClick) marker.on('click', () => onVehicleClick(vehicle.vehicleId))
      marker.addTo(map)
      markersRef.current.push(marker)
    })

    hubs.forEach(hub => {
      const isDestination = hub.id === destinationId
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:${isDestination ? 36 : 28}px;height:${isDestination ? 36 : 28}px;border-radius:4px;background:${isDestination ? '#ef4444' : '#3b82f6'};border:2px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.3)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>
        </div>`,
        iconSize: [28, 28], iconAnchor: [14, 14],
      })
      const marker = L.marker([hub.coordinates.lat, hub.coordinates.lng], { icon })
        .bindTooltip(`<b>${hub.name}</b><br/>${hub.type}`)
      marker.addTo(map)
      markersRef.current.push(marker)
    })

    if (driverLocation) {
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:20px;height:20px;border-radius:50%;background:#6366f1;border:3px solid white;box-shadow:0 0 0 4px rgba(99,102,241,0.3)"></div>`,
        iconSize: [20, 20], iconAnchor: [10, 10],
      })
      const marker = L.marker([driverLocation.lat, driverLocation.lng], { icon }).bindTooltip('Your location')
      marker.addTo(map)
      markersRef.current.push(marker)

      if (routeRef.current) map.removeLayer(routeRef.current)
      const dest = hubs.find(hub => hub.id === destinationId)
      if (showRoute && dest) {
        routeRef.current = L.polyline(
          [[driverLocation.lat, driverLocation.lng], [dest.coordinates.lat, dest.coordinates.lng]],
          { color: '#1D9E75', weight: 3, dashArray: '6 4' }
        ).addTo(map)
      }
    }
  }, [vehicles, hubs, driverLocation, destinationId, showRoute, onVehicleClick, driverNames])

  useEffect(() => {
    if (!mapRef.current) return
    const { map, L } = mapRef.current
    map.eachLayer((layer: { _url?: string; remove?: () => void }) => { if (layer._url) map.removeLayer(layer) })
    L.tileLayer(tileUrl(!!darkMode), { attribution: '© OpenStreetMap' }).addTo(map)
  }, [darkMode])

  return <div ref={containerRef} style={{ height, width: '100%' }} className="z-0 rounded-lg" />
}
