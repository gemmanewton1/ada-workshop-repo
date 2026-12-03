const PHOTON_BASE = "https://photon.komoot.io";

function uniqueParts(parts) {
  const seen = new Set();
  const out = [];
  for (const raw of parts) {
    const part = String(raw || "").trim();
    if (!part) continue;
    const key = part.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(part);
  }
  return out;
}

export function normalizePhotonFeature(feature, index = 0) {
  const props = feature?.properties || {};
  const coords = feature?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;

  const lon = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const city =
    props.city ||
    props.town ||
    props.village ||
    (["city", "town", "village", "borough"].includes(props.type) ? props.name : "") ||
    "";
  const region = props.state || props.county || "";
  const country = props.country || "";
  const primary =
    props.name ||
    props.suburb ||
    props.district ||
    props.locality ||
    props.postcode ||
    city ||
    region ||
    country;

  if (!primary) return null;

  const labelParts = uniqueParts([primary, city, region, country]);
  // Keep stored label compact (up to 3 parts: area, city/region, country)
  const compactParts =
    labelParts.length > 3
      ? [labelParts[0], labelParts[1], labelParts[labelParts.length - 1]]
      : labelParts;
  const label = compactParts.join(", ");
  const secondary = uniqueParts([city, region, country])
    .filter((p) => p.toLowerCase() !== primary.toLowerCase())
    .join(", ");

  return {
    id: `${props.osm_type || "f"}-${props.osm_id || index}-${lat.toFixed(4)}-${lon.toFixed(4)}`,
    primary,
    secondary,
    label,
    city: String(city || "").trim(),
    region: String(region || "").trim(),
    country: String(country || "").trim(),
    lat,
    lon,
  };
}

/**
 * Search places via Photon (photon.komoot.io) using OpenStreetMap data.
 * Returns normalized place suggestions with coordinates.
 */
export async function searchPlaces(query, { limit = 6, signal } = {}) {
  const q = String(query || "").trim();
  if (q.length < 2) return [];

  const url = `${PHOTON_BASE}/api/?q=${encodeURIComponent(q)}&limit=${encodeURIComponent(
    String(limit * 2)
  )}&lang=en`;

  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Photon lookup failed (${response.status})`);
  }

  const data = await response.json();
  const features = Array.isArray(data?.features) ? data.features : [];

  const deduped = [];
  const seenLabels = new Set();
  for (let i = 0; i < features.length; i += 1) {
    const place = normalizePhotonFeature(features[i], i);
    if (!place) continue;
    const key = place.label.toLowerCase();
    if (seenLabels.has(key)) continue;
    seenLabels.add(key);
    deduped.push(place);
    if (deduped.length >= limit) break;
  }

  return deduped;
}

/**
 * Reverse-geocode coordinates via Photon to obtain a human-readable rough area.
 */
export async function reversePlace(lat, lon, { signal } = {}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const url = `${PHOTON_BASE}/reverse?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(
    String(lon)
  )}&lang=en`;

  const response = await fetch(url, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return null;

  const data = await response.json();
  const features = Array.isArray(data?.features) ? data.features : [];
  if (features.length === 0) return null;
  return normalizePhotonFeature(features[0], 0);
}
