import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import NearbyList from "./NearbyList";

// Deterministic small offset. Display only. Not stored. Not exact.
function jitter(userId, cell, lat, lon) {
  const s = `${userId}|${cell}`;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const dx = ((h % 1000) / 1000 - 0.5) * 0.003;
  const dy = (((h >> 10) % 1000) / 1000 - 0.5) * 0.003;
  return [lat + dx, lon + dy];
}

const NearbyMap = ({ users, onConnect }) => {
  const elRef = useRef(null);
  const mapRef = useRef(null);

  const mappable = useMemo(
    () =>
      (users || []).filter(
        (u) => !u.geo?.hidden && u.geo?.lat != null && u.geo?.lon != null
      ),
    [users]
  );

  useEffect(() => {
    if (!elRef.current) return undefined;

    if (!mapRef.current) {
      mapRef.current = L.map(elRef.current, { zoomControl: true, attributionControl: true });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;
    // Clear old markers (not a persistent layer group for brevity in demo).
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.CircleMarker) map.removeLayer(layer);
    });

    const styles = getComputedStyle(document.documentElement);
    const strokeColor = styles.getPropertyValue("--accent").trim() || "currentColor";
    const fillColor = styles.getPropertyValue("--accent-ink").trim() || strokeColor;

    const points = [];
    for (const u of mappable) {
      const [lat, lon] = jitter(u.id || u.username, u.geo.cell, u.geo.lat, u.geo.lon);
      points.push([lat, lon]);
      const name = u.displayName || u.username || "Nearby member";
      const area = u.area?.label || u.geo?.label || "Rough area hidden";

      L.circleMarker([lat, lon], {
        radius: 8,
        color: strokeColor,
        fillColor,
        fillOpacity: 0.72,
        weight: 2,
        title: name,
      })
        .bindPopup(() => {
          const el = document.createElement("div");
          el.className = "nearby-popup";

          const strong = document.createElement("strong");
          strong.textContent = name;

          const detail = document.createElement("span");
          detail.textContent = area;

          el.append(strong, detail);
          return el;
        })
        .addTo(map);
    }

    if (points.length > 0) {
      map.fitBounds(L.latLngBounds(points).pad(0.3), { maxZoom: 13 });
    } else {
      map.setView([51.5, -0.1], 9);
    }

    return () => {};
  }, [mappable]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <section className="nearby-map-section" aria-label="Rough nearby map">
      <div className="map-frame">
        <div className="nearby-map" ref={elRef} role="application" aria-label="Approximate map" />
        <p className="map-legend">
          <span className="map-legend-dot" aria-hidden="true" />
          Approximate area
        </p>
      </div>
      <p className="form-note">Map pins show approximate areas only.</p>
      {/* Always provide a list fallback. */}
      <NearbyList users={users} onConnect={onConnect} />
    </section>
  );
};

export default NearbyMap;
