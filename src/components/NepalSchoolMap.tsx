'use client';

import { useEffect, useRef } from 'react';
import type LType from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { SchoolProspectRecord } from '@/lib/schools/nepal-geography';

interface NepalSchoolMapProps {
  schools: SchoolProspectRecord[];
  selectedId: string | null;
  onSelect: (school: SchoolProspectRecord) => void;
}

export default function NepalSchoolMap({ schools, selectedId, onSelect }: NepalSchoolMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const layerRef = useRef<LType.LayerGroup | null>(null);

  useEffect(() => {
    let mounted = true;
    import('leaflet').then((L) => {
      if (!mounted || !containerRef.current || mapRef.current) return;
      const map = L.map(containerRef.current, {
        center: [28.2, 84.1],
        zoom: 7,
        scrollWheelZoom: true,
      });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
    });
    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    import('leaflet').then((L) => {
      if (!mapRef.current || !layerRef.current) return;
      layerRef.current.clearLayers();
      for (const s of schools) {
        if (s.latitude === null || s.longitude === null) continue;
        const isSelected = s.id === selectedId;
        const color =
          s.outreach_stage === 'OFFICIALLY_ONBOARDED'
            ? '#0D9488'
            : s.coord_precision === 'exact_verified'
              ? '#FF5733'
              : s.coord_precision === 'approximate_geocoded'
                ? '#D97706'
                : '#475569';

        const icon = L.divIcon({
          className: 'babbal-school-pin',
          html: `<div style="width:${isSelected ? 18 : 13}px;height:${isSelected ? 18 : 13}px;border-radius:9999px;background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>`,
          iconSize: [isSelected ? 18 : 13, isSelected ? 18 : 13],
        });

        const marker = L.marker([s.latitude, s.longitude], { icon });
        marker.bindTooltip(`${s.official_name} (${s.district})`, { direction: 'top' });
        marker.on('click', () => onSelect(s));
        marker.addTo(layerRef.current);
      }
    });
  }, [schools, selectedId, onSelect]);

  return (
    <div
      ref={containerRef}
      className="h-[420px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
    />
  );
}
