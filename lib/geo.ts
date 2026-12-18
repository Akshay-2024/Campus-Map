export type LatLngPoint = {
  lat: number;
  lng: number;
};

const EARTH_RADIUS_METERS = 6371000;

/**
 * Computes great-circle distance between two coordinates in meters.
 */
export function haversineMeters(a: LatLngPoint, b: LatLngPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

function projectOntoSegment(
  p: LatLngPoint,
  a: LatLngPoint,
  b: LatLngPoint
): { point: LatLngPoint; distanceMeters: number } {
  const kx = 111320 * Math.cos((a.lat * Math.PI) / 180);
  const ky = 110574;

  const bx = (b.lng - a.lng) * kx;
  const by = (b.lat - a.lat) * ky;
  const px = (p.lng - a.lng) * kx;
  const py = (p.lat - a.lat) * ky;

  const lenSq = bx * bx + by * by;
  const t =
    lenSq === 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / lenSq));

  const projX = t * bx;
  const projY = t * by;

  return {
    point: {
      lat: a.lat + (b.lat - a.lat) * t,
      lng: a.lng + (b.lng - a.lng) * t,
    },
    distanceMeters: Math.hypot(px - projX, py - projY),
  };
}

export type RouteProgress = {
  distanceFromPathMeters: number;
  remainingDistanceMeters: number;
  walkedPath: LatLngPoint[];
  remainingPath: LatLngPoint[];
};

/**
 * Projects the user's live position onto a route polyline and returns:
 * - perpendicular distance from the path (for off-route / reroute detection)
 * - remaining walking distance along the path to the destination
 * - walked and remaining path segments for visual rendering
 */
export function analyzeRouteProgress(
  userPos: LatLngPoint,
  path: LatLngPoint[]
): RouteProgress {
  if (path.length === 0) {
    return {
      distanceFromPathMeters: 0,
      remainingDistanceMeters: 0,
      walkedPath: [],
      remainingPath: [],
    };
  }

  if (path.length === 1) {
    const dist = haversineMeters(userPos, path[0]);
    return {
      distanceFromPathMeters: dist,
      remainingDistanceMeters: dist,
      walkedPath: [],
      remainingPath: path,
    };
  }

  let bestSegIndex = 0;
  let bestProjection = projectOntoSegment(userPos, path[0], path[1]);

  for (let i = 1; i < path.length - 1; i++) {
    const candidate = projectOntoSegment(userPos, path[i], path[i + 1]);
    if (candidate.distanceMeters < bestProjection.distanceMeters) {
      bestProjection = candidate;
      bestSegIndex = i;
    }
  }

  let remainingDistanceMeters = haversineMeters(
    bestProjection.point,
    path[bestSegIndex + 1]
  );

  for (let i = bestSegIndex + 1; i < path.length - 1; i++) {
    remainingDistanceMeters += haversineMeters(path[i], path[i + 1]);
  }

  const walkedPath = [...path.slice(0, bestSegIndex + 1), bestProjection.point];
  const remainingPath = [bestProjection.point, ...path.slice(bestSegIndex + 1)];

  return {
    distanceFromPathMeters: bestProjection.distanceMeters,
    remainingDistanceMeters,
    walkedPath,
    remainingPath,
  };
}

