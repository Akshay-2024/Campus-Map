"use client";

import { useEffect, useRef } from "react";
import { useMap, useMapsLibrary } from "@vis.gl/react-google-maps";

type Props = {
  start: [number, number] | null;
  end: [number, number] | null;
  setDistance: (distance: number) => void;
  setTime: (time: number) => void;
};

export default function RouteMachine({ start, end, setDistance, setTime }: Props) {
  const map = useMap();
  const routesLibrary = useMapsLibrary("routes");

  const directionsServiceRef = useRef<google.maps.DirectionsService | null>(null);
  const directionsRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);

  useEffect(() => {
    if (!routesLibrary || !map) return;

    const service = new routesLibrary.DirectionsService();
    const renderer = new routesLibrary.DirectionsRenderer({
      map,
      suppressMarkers: true,
      polylineOptions: {
        strokeColor: "#2563eb",
        strokeWeight: 6,
        strokeOpacity: 0.9,
      },
    });

    directionsServiceRef.current = service;
    directionsRendererRef.current = renderer;

    return () => {
      renderer.setMap(null);
      directionsServiceRef.current = null;
      directionsRendererRef.current = null;
    };
  }, [routesLibrary, map]);

  const startLat = start?.[0] ?? null;
  const startLng = start?.[1] ?? null;
  const endLat = end?.[0] ?? null;
  const endLng = end?.[1] ?? null;

  useEffect(() => {
    const service = directionsServiceRef.current;
    const renderer = directionsRendererRef.current;
    if (!service || !renderer || !map) return;

    if (
      startLat === null ||
      startLng === null ||
      endLat === null ||
      endLng === null
    ) {
      renderer.setMap(null);
      setDistance(0);
      setTime(0);
      return;
    }

    let cancelled = false;
    renderer.setMap(map);

    service
      .route({
        origin: { lat: startLat, lng: startLng },
        destination: { lat: endLat, lng: endLng },
        travelMode: google.maps.TravelMode.WALKING,
      })
      .then((response) => {
        if (cancelled) return;
        renderer.setDirections(response);

        const legs = response.routes[0]?.legs ?? [];
        const totalDistance = legs.reduce(
          (sum, leg) => sum + (leg.distance?.value ?? 0),
          0
        );
        const totalTime = legs.reduce(
          (sum, leg) => sum + (leg.duration?.value ?? 0),
          0
        );

        setDistance(totalDistance);
        setTime(totalTime);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn("Google Directions request failed:", err);
        renderer.setMap(null);
        setDistance(0);
        setTime(0);
      });

    return () => {
      cancelled = true;
      renderer.setMap(null);
    };
  }, [
    routesLibrary,
    map,
    startLat,
    startLng,
    endLat,
    endLng,
    setDistance,
    setTime,
  ]);

  return null;
}
