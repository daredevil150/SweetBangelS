/**
 * Geospatial utilities for Nearby Dating
 * Haversine formula calculation and client-safe location obfuscation
 */

/**
 * Calculates great-circle distance between two points in kilometers
 * using the Haversine formula.
 */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in kilometers
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10; // 1 decimal place precision
}

/**
 * Returns a rounded, privacy-preserving distance label.
 * NEVER returns exact coordinates.
 */
export function formatRoundedDistance(km: number): string {
  if (km < 0.5) return '< 500 m away';
  if (km < 1) return '0.8 km away';
  return `${Math.round(km)} km away`;
}

/**
 * Computes a freshness boost score from the "last_active_at" string or timestamp.
 * Returns minutes elapsed since activity (smaller is fresher).
 */
export function getMinutesSinceActive(lastActiveStr: string): number {
  const clean = lastActiveStr.toLowerCase();
  if (clean.includes('just now') || clean.includes('online')) return 0;
  if (clean.includes('active now')) return 1;

  const mMatch = clean.match(/(\d+)\s*m/);
  if (mMatch) return parseInt(mMatch[1], 10);

  const hMatch = clean.match(/(\d+)\s*h/);
  if (hMatch) return parseInt(hMatch[1], 10) * 60;

  const dMatch = clean.match(/(\d+)\s*d/);
  if (dMatch) return parseInt(dMatch[1], 10) * 1440;

  // Fallback ISO date parse
  const parsed = new Date(lastActiveStr).getTime();
  if (!isNaN(parsed)) {
    const diffMs = Date.now() - parsed;
    return Math.max(0, Math.floor(diffMs / 60000));
  }

  return 9999;
}
