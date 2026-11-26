import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { DonorProfile } from '../types/blood';

interface DonorMapProps {
  donors: DonorProfile[];
  center: { lat: number; lng: number };
  onSelectDonor?: (donor: DonorProfile) => void;
  heightClass?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function DonorMap({
  donors,
  center,
  onSelectDonor,
  heightClass = 'h-[420px]',
}: DonorMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 11,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const mappableDonors = donors.filter(
      (d) => typeof d.location.lat === 'number' && typeof d.location.lng === 'number'
    );

    if (mappableDonors.length === 0) {
      map.setView([center.lat, center.lng], 11);
      return;
    }

    const bounds: L.LatLngExpression[] = [];

    mappableDonors.forEach((donor) => {
      const lat = donor.location.lat as number;
      const lng = donor.location.lng as number;
      bounds.push([lat, lng]);

      const bgColor = donor.isAvailable ? '#C62828' : '#6B7280';
      const icon = L.divIcon({
        className: 'bdf-custom-marker',
        html: `<div style="background:${bgColor};color:#FFFFFF;font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:11px;line-height:1;padding:6px 8px;border-radius:8px;border:2px solid #FFFFFF;box-shadow:0 3px 10px rgba(0,0,0,0.22);white-space:nowrap;transform:translate(-50%,-50%);">${escapeHtml(donor.bloodGroup)}</div>`,
        iconSize: [36, 26],
        iconAnchor: [18, 13],
      });

      const marker = L.marker([lat, lng], { icon });

      const distanceText =
        donor.distanceKm !== null && donor.distanceKm !== undefined
          ? `${donor.distanceKm} km away`
          : escapeHtml(donor.location.state);

      const popupDiv = document.createElement('div');
      popupDiv.style.minWidth = '190px';
      popupDiv.innerHTML = `
        <div style="font-family:'DM Sans',sans-serif;color:#252525;">
          <div style="font-weight:700;font-size:14px;margin-bottom:2px;">${escapeHtml(donor.fullName)}</div>
          <div style="font-size:12px;color:#525252;margin-bottom:6px;">
            ${escapeHtml(donor.bloodGroup)} · ${escapeHtml(donor.location.area)}, ${escapeHtml(donor.location.city)}
          </div>
          <div style="font-size:11px;color:#525252;margin-bottom:8px;">
            PIN ${escapeHtml(donor.location.pincode)} · ${distanceText}
          </div>
        </div>
      `;

      if (onSelectDonor) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'Connect with Donor';
        btn.style.cssText =
          'width:100%;padding:6px 10px;background:#C62828;color:#fff;border:none;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer;';
        btn.onclick = () => onSelectDonor(donor);
        popupDiv.appendChild(btn);
      }

      marker.bindPopup(popupDiv);
      marker.addTo(group);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 13);
    } else {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: 13 });
    }
  }, [donors, center.lat, center.lng, onSelectDonor]);

  const mappedCount = donors.filter(
    (d) => typeof d.location.lat === 'number' && typeof d.location.lng === 'number'
  ).length;

  return (
    <div className="rounded-xl border border-neutral-200 overflow-hidden bg-neutral-100">
      <div ref={containerRef} className={`w-full ${heightClass}`} aria-label="OpenStreetMap of blood donors in India" />
      <div className="px-4 py-2.5 bg-white border-t border-neutral-200 flex items-center justify-between text-xs text-neutral-600">
        <span>OpenStreetMap India · Distances measured in kilometers (km)</span>
        <span className="tabular-nums font-medium text-[#252525]">
          {mappedCount} donor marker{mappedCount === 1 ? '' : 's'} shown
        </span>
      </div>
    </div>
  );
}
