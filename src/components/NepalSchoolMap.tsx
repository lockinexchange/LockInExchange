'use client';

import { useEffect, useRef, useState } from 'react';
import type LType from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { SchoolProspectRecord } from '@/lib/schools/nepal-geography';

interface NepalSchoolMapProps {
  schools: SchoolProspectRecord[];
  selectedId: string | null;
  onSelect: (school: SchoolProspectRecord) => void;
}

type EsriLayerKey = 'street' | 'topo' | 'satellite';

const ESRI_LAYERS: Record<EsriLayerKey, { label: string; url: string; attribution: string }> = {
  street: {
    label: 'Esri Street',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ, USGS, Intermap',
  },
  topo: {
    label: 'Esri Topo',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ, TomTom, USGS',
  },
  satellite: {
    label: 'Esri Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
  },
};

export default function NepalSchoolMap({ schools, selectedId, onSelect }: NepalSchoolMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const tileRef = useRef<LType.TileLayer | null>(null);
  const layerRef = useRef<LType.LayerGroup | null>(null);
  const [baseLayer, setBaseLayer] = useState<EsriLayerKey>('street');

  useEffect(() => {
    let mounted = true;
    import('leaflet').then((L) => {
      if (!mounted || !containerRef.current || mapRef.current) return;
      const map = L.map(containerRef.current, {
        center: [28.2, 84.1],
        zoom: 7,
        scrollWheelZoom: true,
      });
      const cfg = ESRI_LAYERS.street;
      tileRef.current = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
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
      if (!mapRef.current) return;
      if (tileRef.current) {
        mapRef.current.removeLayer(tileRef.current);
      }
      const cfg = ESRI_LAYERS[baseLayer];
      tileRef.current = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: 18,
      }).addTo(mapRef.current);
    });
  }, [baseLayer]);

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
            : s.official_email
              ? '#FF5733'
              : s.coord_precision === 'exact_verified'
                ? '#0B1120'
                : s.coord_precision === 'approximate_geocoded'
                  ? '#D97706'
                  : '#64748B';

        const icon = L.divIcon({
          className: 'babbal-school-pin',
          html: `<div style="width:${isSelected ? 18 : 12}px;height:${isSelected ? 18 : 12}px;border-radius:9999px;background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>`,
          iconSize: [isSelected ? 18 : 12, isSelected ? 18 : 12],
        });

        const marker = L.marker([s.latitude, s.longitude], { icon });
        marker.bindTooltip(`${s.official_name} (${s.district})`, { direction: 'top' });
        marker.on('click', () => onSelect(s));
        marker.addTo(layerRef.current);
      }
    });
  }, [schools, selectedId, onSelect]);

  return (
    <div className="relative">
      <div className="absolute right-3 top-3 z-[400] flex gap-1 rounded-xl bg-white/95 p-1 shadow-md ring-1 ring-slate-200">
        {(Object.keys(ESRI_LAYERS) as EsriLayerKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setBaseLayer(key)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              baseLayer === key
                ? 'bg-[#0B1120] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {ESRI_LAYERS[key].label}
          </button>
        ))}
      </div>
      <div
        ref={containerRef}
        className="h-[440px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
      />
    </div>
  );
}
