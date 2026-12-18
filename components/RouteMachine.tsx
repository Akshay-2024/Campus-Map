"use client";

import { useEffect, useRef } from "react";
import { useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import type { LatLngPoint } from "../lib/geo";
import { haversineMeters } from "../lib/geo";
import type { RouteResult, RouteStep } from "../types/route";

type Props = {
  start: [number, number] | null;
  end: [number, number] | null;
  walkedPath?: LatLngPoint[];
  remainingPath?: LatLngPoint[];
  onRouteChange: (result: RouteResult | null) => void;
  onLoadingChange?: (loading: boolean) => void;
  onErrorChange?: (error: string | null) => void;
};

function stripHtml(html: string): string {
  return html
    .replace(/<div[^>]*>/gi, ". ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s*\.\s*/g, ". ")
    .replace(/\s+/g, " ")
    .replace(/^\.\s*/, "")
    .trim();
}

function toLatLngLiteralList(
  pts: Array<{ lat: number | (() => number); lng: number | (() => number) }>
): LatLngPoint[] {
  return pts.map((p) => ({
    lat: typeof p.lat === "function" ? p.lat() : p.lat,
    lng: typeof p.lng === "function" ? p.lng() : p.lng,
  }));
}

type OrsGeoJsonResponse = {
  features?: Array<{
    geometry?: {
      coordinates?: [number, number][];
    };
    properties?: {
      summary?: {
        distance?: number;
        duration?: number;
      };
      segments?: Array<{
        steps?: Array<{
          instruction?: string;
          distance?: number;
          duration?: number;
        }>;
      }>;
    };
  }>;
};

export default function RouteMachine({
  start,
  end,
  walkedPath = [],
  remainingPath = [],
  onRouteChange,
  onLoadingChange,
  onErrorChange,
}: Props) {
  const map = useMap();
  const routesLibrary = useMapsLibrary("routes");

  const walkedPolyRef = useRef<google.maps.Polyline | null>(null);
  const remainingPolyRef = useRef<google.maps.Polyline | null>(null);

  const onRouteChangeRef = useRef(onRouteChange);
  const onLoadingChangeRef = useRef(onLoadingChange);
  const onErrorChangeRef = useRef(onErrorChange);

  useEffect(() => {
    onRouteChangeRef.current = onRouteChange;
    onLoadingChangeRef.current = onLoadingChange;
    onErrorChangeRef.current = onErrorChange;
  });

  const startLat = start?.[0] ?? null;
  const startLng = start?.[1] ?? null;
  const endLat = end?.[0] ?? null;
  const endLng = end?.[1] ?? null;

  // Fetch route when request endpoints change (new route or off-route reroute)
  useEffect(() => {
    if (!map || !routesLibrary) return;

    if (
      startLat === null ||
      startLng === null ||
      endLat === null ||
      endLng === null
    ) {
      onRouteChangeRef.current(null);
      onLoadingChangeRef.current?.(false);
      onErrorChangeRef.current?.(null);
      return;
    }

    if (
      Math.abs(startLat - endLat) < 1e-6 &&
      Math.abs(startLng - endLng) < 1e-6
    ) {
      onRouteChangeRef.current({
        distanceMeters: 0,
        durationSeconds: 0,
        steps: [
          {
            instruction: "Start and destination are the same location.",
            distanceMeters: 0,
            durationSeconds: 0,
          },
        ],
        path: [{ lat: startLat, lng: startLng }],
      });
      onLoadingChangeRef.current?.(false);
      onErrorChangeRef.current?.(null);
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();

    const origin = { lat: startLat, lng: startLng };
    const destination = { lat: endLat, lng: endLng };

    const fitPathBounds = (points: LatLngPoint[]) => {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(origin);
      bounds.extend(destination);
      for (const pt of points) {
        bounds.extend(pt);
      }
      map.fitBounds(bounds, 72);
    };

    const run = async () => {
      onErrorChangeRef.current?.(null);
      onLoadingChangeRef.current?.(true);

      // 1. Try modern Google Maps JS Routes API (Route.computeRoutes)
      if (typeof routesLibrary.Route?.computeRoutes === "function") {
        try {
          const { routes } = await routesLibrary.Route.computeRoutes({
            origin,
            destination,
            travelMode: "WALKING",
            fields: ["distanceMeters", "durationMillis", "path", "legs", "viewport"],
          });

          if (cancelled) return;

          const primary = routes?.[0];
          if (primary) {
            const legPath = (primary.legs ?? []).flatMap((leg) =>
              leg.path ? toLatLngLiteralList(leg.path) : []
            );
            const path =
              primary.path?.length
                ? toLatLngLiteralList(primary.path)
                : legPath.length
                  ? legPath
                  : [origin, destination];

            if (primary.viewport) {
              map.fitBounds(primary.viewport, 72);
            } else if (path.length) {
              fitPathBounds(path);
            }

            const steps: RouteStep[] = (primary.legs ?? []).flatMap((leg) =>
              (leg.steps ?? [])
                .filter((s) => Boolean(s.instructions))
                .map((s) => ({
                  instruction: stripHtml(s.instructions ?? ""),
                  distanceMeters: s.distanceMeters ?? 0,
                  durationSeconds: Math.round((s.staticDurationMillis ?? 0) / 1000),
                }))
            );

            onRouteChangeRef.current({
              distanceMeters: primary.distanceMeters ?? 0,
              durationSeconds: Math.round((primary.durationMillis ?? 0) / 1000),
              steps,
              path,
            });
            onLoadingChangeRef.current?.(false);
            return;
          }
        } catch (err) {
          if (cancelled) return;
          console.warn("Google Route.computeRoutes unavailable, trying DirectionsService:", err);
        }
      }

      // 2. Fallback to Google DirectionsService (legacy Directions API)
      try {
        const service = new routesLibrary.DirectionsService();
        const response = await service.route({
          origin,
          destination,
          travelMode: google.maps.TravelMode.WALKING,
        });

        if (cancelled) return;

        const primaryRoute = response.routes[0];
        const legs = primaryRoute?.legs ?? [];
        const distanceMeters = legs.reduce(
          (sum, leg) => sum + (leg.distance?.value ?? 0),
          0
        );
        const durationSeconds = legs.reduce(
          (sum, leg) => sum + (leg.duration?.value ?? 0),
          0
        );
        const steps: RouteStep[] = legs.flatMap((leg) =>
          (leg.steps ?? []).map((step) => ({
            instruction: stripHtml(step.instructions ?? ""),
            distanceMeters: step.distance?.value ?? 0,
            durationSeconds: step.duration?.value ?? 0,
          }))
        );

        const detailedPath = legs.flatMap((leg) =>
          (leg.steps ?? []).flatMap((step) =>
            step.path ? toLatLngLiteralList(step.path) : []
          )
        );
        const path =
          detailedPath.length > 0
            ? detailedPath
            : primaryRoute?.overview_path?.length
              ? toLatLngLiteralList(primaryRoute.overview_path)
              : [origin, destination];

        if (primaryRoute?.bounds) {
          map.fitBounds(primaryRoute.bounds, 72);
        } else {
          fitPathBounds(path);
        }

        onRouteChangeRef.current({
          distanceMeters,
          durationSeconds,
          steps,
          path,
        });
        onLoadingChangeRef.current?.(false);
        return;
      } catch (err) {
        if (cancelled) return;
        console.warn("Google DirectionsService unavailable, trying OpenRouteService:", err);
      }

      // 3. Fallback to OpenRouteService foot-walking (uses NEXT_PUBLIC_ORS_API_KEY)
      const orsKey = process.env.NEXT_PUBLIC_ORS_API_KEY;
      if (orsKey) {
        try {
          const res = await fetch(
            "https://api.openrouteservice.org/v2/directions/foot-walking/geojson",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: orsKey,
              },
              body: JSON.stringify({
                coordinates: [
                  [startLng, startLat],
                  [endLng, endLat],
                ],
                radiuses: [1000, 1000],
              }),
              signal: abortController.signal,
            }
          );

          if (!res.ok) {
            throw new Error(`ORS returned ${res.status}`);
          }

          const data = (await res.json()) as OrsGeoJsonResponse;
          if (cancelled) return;

          const feature = data.features?.[0];
          const rawCoords = feature?.geometry?.coordinates ?? [];
          if (rawCoords.length > 0) {
            const path = rawCoords.map(([lng, lat]) => ({ lat, lng }));
            fitPathBounds(path);

            const summary = feature?.properties?.summary;
            const steps: RouteStep[] = (feature?.properties?.segments ?? []).flatMap(
              (seg) =>
                (seg.steps ?? [])
                  .filter((s) => Boolean(s.instruction))
                  .map((s) => ({
                    instruction: s.instruction ?? "",
                    distanceMeters: Math.round(s.distance ?? 0),
                    durationSeconds: Math.round(s.duration ?? 0),
                  }))
            );

            onRouteChangeRef.current({
              distanceMeters: Math.round(summary?.distance ?? 0),
              durationSeconds: Math.round(summary?.duration ?? 0),
              steps,
              path,
            });
            onLoadingChangeRef.current?.(false);
            return;
          }
        } catch (err) {
          if (cancelled || (err instanceof Error && err.name === "AbortError")) return;
          console.warn("OpenRouteService fallback failed:", err);
        }
      }

      if (cancelled) return;
      // 4. Direct-line fallback so a path always renders even if all routing APIs fail
      const directMeters = Math.round(haversineMeters(origin, destination));
      const directSeconds = Math.max(1, Math.round(directMeters / (80 / 60)));
      const directPath = [origin, destination];
      fitPathBounds(directPath);

      onRouteChangeRef.current({
        distanceMeters: directMeters,
        durationSeconds: directSeconds,
        steps: [
          {
            instruction:
              "Head directly toward destination (turn-by-turn routing API unavailable for this location).",
            distanceMeters: directMeters,
            durationSeconds: directSeconds,
          },
        ],
        path: directPath,
      });
      onLoadingChangeRef.current?.(false);
      onErrorChangeRef.current?.(null);
    };

    void run();

    return () => {
      cancelled = true;
      abortController.abort();
    };
  }, [routesLibrary, map, startLat, startLng, endLat, endLng]);

  // Render walked trail + remaining route polyline smoothly as the user walks
  useEffect(() => {
    if (!map) return;

    if (walkedPath.length >= 2) {
      if (!walkedPolyRef.current) {
        walkedPolyRef.current = new google.maps.Polyline({
          map,
          path: walkedPath,
          strokeColor: "#94a3b8",
          strokeWeight: 5,
          strokeOpacity: 0.65,
          zIndex: 1,
        });
      } else {
        walkedPolyRef.current.setPath(walkedPath);
        walkedPolyRef.current.setMap(map);
      }
    } else if (walkedPolyRef.current) {
      walkedPolyRef.current.setMap(null);
    }

    if (remainingPath.length >= 2) {
      if (!remainingPolyRef.current) {
        remainingPolyRef.current = new google.maps.Polyline({
          map,
          path: remainingPath,
          strokeColor: "#2563eb",
          strokeWeight: 6,
          strokeOpacity: 0.92,
          zIndex: 2,
        });
      } else {
        remainingPolyRef.current.setPath(remainingPath);
        remainingPolyRef.current.setMap(map);
      }
    } else if (remainingPolyRef.current) {
      remainingPolyRef.current.setMap(null);
    }
  }, [map, walkedPath, remainingPath]);

  useEffect(() => {
    return () => {
      walkedPolyRef.current?.setMap(null);
      remainingPolyRef.current?.setMap(null);
    };
  }, []);

  return null;
}
