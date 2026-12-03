'use client';

import { useEffect, useRef, useState } from 'react';
import type LType from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RefreshCw } from 'lucide-react';
import { PublicNearbyListing } from '@/lib/geo/nearby';

interface LeafletMapCanvasProps {
  center: { lat: number; lng: number };
  items: PublicNearbyListing[];
  selectedId: string | null;
  onSelect: (item: PublicNearbyListing) => void;
  onSearchBounds?: (bounds: { north: number; south: number; east: number; west: number }) => void;
}

export function LeafletMapCanvas({
  center,
  items,
  selectedId,
  onSelect,
  onSearchBounds,
}: LeafletMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const markersLayerRef = useRef<LType.LayerGroup | null>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const [mapMoved, setMapMoved] = useState(false);

  // Initialize Leaflet map once
  useEffect(() => {
    let active = true;
    import('leaflet').then((L) => {
      if (!active || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom: 12,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;

      map.on('moveend', () => {
        setMapMoved(true);
      });
    });

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-center when city/region changes
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView([center.lat, center.lng], 12, { animate: true });
      setMapMoved(false);
    }
  }, [center.lat, center.lng]);

  // Render Exchange & Give Away markers
  useEffect(() => {
    const L = leafletRef.current;
    const layer = markersLayerRef.current;
    if (!L || !layer) return;

    layer.clearLayers();

    for (const item of items) {
      const isGiveAway = item.listingIntention === 'GIVE_AWAY';
      const isSelected = item.id === selectedId;

      const bg = isGiveAway ? '#0D9488' : '#FF5733';
      const label = isGiveAway ? 'FREE' : 'EX';
      const ring = isSelected ? '0 0 0 4px rgba(11,17,32,0.45)' : '0 4px 12px rgba(11,17,32,0.28)';
      const scale = isSelected ? 'scale(1.14)' : 'scale(1)';

      const icon = L.divIcon({
        className: 'babbal-custom-marker',
        html: `<div style="display:inline-flex;align-items:center;gap:4px;background:${bg};color:#fff;font-weight:800;font-size:10px;padding:5px 9px;border-radius:9999px;border:2px solid #fff;box-shadow:${ring};transform:${scale};white-space:nowrap;cursor:pointer;">
          <span>${isGiveAway ? '🎁' : '⇄'}</span>
          <span>${label}</span>
        </div>`,
        iconSize: [64, 28],
        iconAnchor: [32, 14],
      });

      const marker = L.marker([item.publicLat, item.publicLng], { icon });
      marker.on('click', () => onSelect(item));
      marker.addTo(layer);
    }
  }, [items, selectedId, onSelect]);

  // Pan to selected marker
  useEffect(() => {
    if (!selectedId || !mapRef.current) return;
    const found = items.find((i) => i.id === selectedId);
    if (found) {
      mapRef.current.panTo([found.publicLat, found.publicLng], { animate: true });
    }
  }, [selectedId, items]);

  function handleSearchThisArea() {
    if (!mapRef.current || !onSearchBounds) return;
    const b = mapRef.current.getBounds();
    onSearchBounds({
      north: b.getNorth(),
      south: b.getSouth(),
      east: b.getEast(),
      west: b.getWest(),
    });
    setMapMoved(false);
  }

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full z-0" />
      {mapMoved && onSearchBounds && (
        <button
          type="button"
          onClick={handleSearchThisArea}
          className="absolute left-1/2 top-4 z-[400] inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#0B1120] px-4 py-2 text-xs font-extrabold text-white shadow-lg transition hover:bg-[#FF5733]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Search this area
        </button>
      )}
    </div>
  );
}
