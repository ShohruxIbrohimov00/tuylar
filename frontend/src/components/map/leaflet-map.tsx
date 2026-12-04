"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";

export const TASHKENT: [number, number] = [41.311, 69.279];

const pin = L.divIcon({
  className: "",
  html: '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:#02a2fe;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);transform:rotate(-45deg)"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 22],
});

type Props = {
  lat: number | null;
  lng: number | null;
  /** berilsa — xaritaga bosib nuqta tanlanadi */
  onPick?: (lat: number, lng: number) => void;
  className?: string;
};

export default function LeafletMap({ lat, lng, onPick, className }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });

  useEffect(() => {
    if (!el.current || map.current) return;
    const has = lat != null && lng != null;
    const m = L.map(el.current, { scrollWheelZoom: false }).setView(has ? [lat, lng] : TASHKENT, has ? 15 : 11);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(m);
    if (has) marker.current = L.marker([lat, lng], { icon: pin }).addTo(m);
    m.on("click", (e: L.LeafletMouseEvent) => pick.current?.(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)));
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      marker.current = null;
    };
    // xarita bir marta yaratiladi; keyingi o'zgarishlar pastdagi effektda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (lat == null || lng == null) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (marker.current) marker.current.setLatLng([lat, lng]);
    else marker.current = L.marker([lat, lng], { icon: pin }).addTo(m);
    if (!m.getBounds().contains([lat, lng])) m.setView([lat, lng]);
  }, [lat, lng]);

  return <div ref={el} className={className ?? "h-64 w-full"} style={{ zIndex: 0 }} />;
}
