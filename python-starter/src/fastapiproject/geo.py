"""Coarse location helpers.

The app never stores or returns exact coordinates. We convert optional precise
browser coordinates into a coarse grid cell and keep only the cell center.
"""

from __future__ import annotations

import hashlib
import math
import re
from typing import Optional

# Cell size in degrees. 1 km ~= 0.01 deg; 5 km ~= 0.05 deg. Rough, not exact.
_PRECISION_STEP = {
    "1km": 0.01,
    "5km": 0.05,
    "hidden": 0.0,
}

_CELL_RE = re.compile(r"^(-?\d+):(-?\d+):(0\.\d+)$")


def _step(precision: str) -> float:
    return _PRECISION_STEP.get(precision, 0.01)


def coarse_cell(lat: float, lon: float, precision: str = "5km") -> str:
    """Return a coarse grid cell string; never returns exact coordinates."""
    if precision == "hidden":
        return ""
    step = _step(precision)
    if step <= 0:
        return ""
    gx = math.floor(lat / step)
    gy = math.floor(lon / step)
    return f"{gx}:{gy}:{step}"


def cell_center(cell: str) -> tuple[float, float]:
    """Return the center of a coarse cell. Not the user's exact location."""
    match = _CELL_RE.match(cell or "")
    if not match:
        return (0.0, 0.0)
    gx = int(match.group(1))
    gy = int(match.group(2))
    step = float(match.group(3))
    return (round((gx + 0.5) * step, 6), round((gy + 0.5) * step, 6))


def grid_neighbors(cell: str) -> list[str]:
    """Return the cell plus 8 neighbors for a coarse grid cell."""
    match = _CELL_RE.match(cell or "")
    if not match:
        return [cell] if cell else []
    gx = int(match.group(1))
    gy = int(match.group(2))
    step = match.group(3)
    out = []
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            out.append(f"{gx + dx}:{gy + dy}:{step}")
    return out


def jitter(user_id: str, cell: str) -> tuple[float, float]:
    """Deterministic small offset for display. Not stored; not exact."""
    digest = hashlib.sha256(f"{user_id}|{cell}".encode("utf-8")).hexdigest()
    # Map two bytes to small offsets in roughly +/- 0.0015 degrees.
    dx = (int(digest[0:4], 16) / 65535.0 - 0.5) * 0.003
    dy = (int(digest[4:8], 16) / 65535.0 - 0.5) * 0.003
    return (dx, dy)


def make_geo(
    lat: Optional[float],
    lon: Optional[float],
    precision: str = "5km",
    label: str = "",
    hidden: bool = False,
) -> dict:
    """Build a stored `geo` object. Discards exact input coordinates."""
    if hidden or precision == "hidden" or lat is None or lon is None:
        return {
            "cell": "",
            "lat": None,
            "lon": None,
            "precision": "hidden" if hidden or precision == "hidden" else precision,
            "hidden": bool(hidden or precision == "hidden"),
            "label": label.strip() if label else "",
        }

    cell = coarse_cell(float(lat), float(lon), precision=precision)
    center_lat, center_lon = cell_center(cell)
    return {
        "cell": cell,
        "lat": center_lat,
        "lon": center_lon,
        "precision": precision,
        "hidden": False,
        "label": label.strip() if label else "",
    }


def coarsen_geo(geo: object, fallback_label: str = "") -> dict:
    """Re-coarsen incoming geo. Never trust client-sent exact coordinates.

    Accepts a `Geo`-like object or dict. If a coarse `cell` is already supplied
    and no precise lat/lon is present, keep it. Otherwise rebuild from lat/lon.
    """
    if geo is None:
        return make_geo(None, None, precision="5km", label=fallback_label, hidden=False)

    getter = geo.model_dump if hasattr(geo, "model_dump") else (geo.get if isinstance(geo, dict) else None)
    if getter is None:
        return make_geo(None, None, precision="5km", label=fallback_label, hidden=False)

    data = geo.model_dump() if hasattr(geo, "model_dump") else dict(geo)
    hidden = bool(data.get("hidden")) or data.get("precision") == "hidden"
    label = (data.get("label") or fallback_label or "").strip()
    precision = data.get("precision") or "5km"
    if precision not in ("1km", "5km", "hidden"):
        precision = "5km"

    if hidden:
        return make_geo(None, None, precision="hidden", label=label, hidden=True)

    lat = data.get("lat")
    lon = data.get("lon")
    if lat is not None and lon is not None:
        return make_geo(lat, lon, precision=precision, label=label, hidden=False)

    # Already-coarse cell with no precise coordinates.
    cell = data.get("cell") or ""
    if cell and _CELL_RE.match(cell):
        center_lat, center_lon = cell_center(cell)
        return {
            "cell": cell,
            "lat": center_lat,
            "lon": center_lon,
            "precision": precision,
            "hidden": False,
            "label": label,
        }

    return make_geo(None, None, precision=precision, label=label, hidden=False)


def normalize_area(
    label: str = "",
    city: str = "",
    region: str = "",
    country: str = "",
) -> dict:
    return {
        "label": (label or "").strip(),
        "city": (city or "").strip(),
        "region": (region or "").strip(),
        "country": (country or "").strip(),
    }
