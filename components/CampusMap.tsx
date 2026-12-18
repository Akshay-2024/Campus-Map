"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  APILoadingStatus,
  APIProvider,
  ControlPosition,
  InfoWindow,
  Map,
  Marker,
  useApiIsLoaded,
  useApiLoadingStatus,
  useMap,
  useMarkerRef,
} from "@vis.gl/react-google-maps";
import { Loader2 } from "lucide-react";
import RouteMachine from "./RouteMachine";
import { Location } from "../types/location";
import type { RoutePoint, RouteResult } from "../types/route";
import { analyzeRouteProgress, haversineMeters } from "../lib/geo";
import { getEndpointBadgeUrl, getMarkerIconUrl } from "./MarkerIcon";
import MapLegend from "./MapLegend";
import MapLoader from "./MapLoader";
import UserLocation from "./UserLocation";
import DirectionsPanel from "./DirectionsPanel";

const CAMPUS_CENTER = { lat: 8.563532, lng: 76.88798 };
const OFF_ROUTE_THRESHOLD_METERS = 25;
const REROUTE_COOLDOWN_MS = 8000;
const ARRIVAL_THRESHOLD_METERS = 20;

const CLEAN_CAMPUS_MAP_STYLES: google.maps.MapTypeStyle[] = [
  {
    featureType: "poi",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "transit.station",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
];

function MapApiStatusOverlay() {
  const status = useApiLoadingStatus();

  if (
    status === APILoadingStatus.NOT_LOADED ||
    status === APILoadingStatus.LOADING
  ) {
    return <MapLoader label="Loading Google Maps..." />;
  }

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1100,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          background: "rgba(249, 249, 255, 0.94)",
          fontFamily: "var(--cn-font)",
        }}
      >
        <div
          style={{
            maxWidth: 380,
            background: "var(--cn-surface-white)",
            border: "1px solid #fecaca",
            borderRadius: "var(--cn-radius-md)",
            padding: "18px 20px",
            boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "#b91c1c",
              marginBottom: 6,
            }}
          >
            Unable to load Google Maps
          </div>
          <p
            style={{
              fontSize: 12,
              color: "var(--cn-on-surface-variant)",
              lineHeight: 1.5,
            }}
          >
            Check your internet connection and verify{" "}
            <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> in <code>.env.local</code>.
          </p>
        </div>
      </div>
    );
  }

  return null;
}

function MapCameraController({
  selectedLocation,
  userLocation,
  hasActiveRoute,
  followUser,
}: {
  selectedLocation: Location | null;
  userLocation: [number, number] | null;
  hasActiveRoute: boolean;
  followUser: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedLocation || hasActiveRoute) return;
    map.panTo({ lat: selectedLocation.lat, lng: selectedLocation.lng });
    map.setZoom(18);
  }, [map, selectedLocation, hasActiveRoute]);

  useEffect(() => {
    if (!map || !userLocation || !followUser) return;
    map.panTo({ lat: userLocation[0], lng: userLocation[1] });
    if ((map.getZoom() ?? 17) < 17) {
      map.setZoom(17);
    }
  }, [map, userLocation, followUser]);

  return null;
}

function EndpointBadge({
  point,
  badgeText,
  color,
}: {
  point: RoutePoint;
  badgeText: string;
  color: string;
}) {
  const isLoaded = useApiIsLoaded();
  if (!isLoaded) return null;

  return (
    <Marker
      position={{ lat: point.lat, lng: point.lng }}
      zIndex={200}
      title={`${badgeText}: ${point.label}`}
      icon={{
        url: getEndpointBadgeUrl(badgeText, color),
        scaledSize: new google.maps.Size(28, 28),
        anchor: new google.maps.Point(14, 42),
      }}
    />
  );
}

function CampusLocationMarker({
  location,
  isSelected,
  isFaded,
  isPopupOpen,
  onOpenPopup,
  onClosePopup,
  onDirectionsTo,
  onDirectionsFrom,
}: {
  location: Location;
  isSelected: boolean;
  isFaded: boolean;
  isPopupOpen: boolean;
  onOpenPopup: () => void;
  onClosePopup: () => void;
  onDirectionsTo: (loc: Location) => void;
  onDirectionsFrom: (loc: Location) => void;
}) {
  const isLoaded = useApiIsLoaded();
  const [markerRef, marker] = useMarkerRef();

  if (!isLoaded) return null;

  return (
    <>
      <Marker
        ref={markerRef}
        position={{ lat: location.lat, lng: location.lng }}
        title={location.name}
        zIndex={isSelected ? 50 : isFaded ? 0 : 10}
        opacity={1}
        optimized={false}
        icon={{
          url: getMarkerIconUrl(location.category, isSelected, isFaded),
          scaledSize: new google.maps.Size(46, 46),
          anchor: new google.maps.Point(23, 23),
        }}
        onClick={onOpenPopup}
      />

      {isPopupOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={onClosePopup}>
          <div
            style={{
              fontFamily: "var(--cn-font)",
              maxWidth: 230,
              color: "var(--cn-on-surface)",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div>
              <strong style={{ display: "block", fontSize: 13, marginBottom: 2 }}>
                {location.name}
              </strong>
              {location.description && (
                <span style={{ fontSize: 12, color: "var(--cn-on-surface-variant)" }}>
                  {location.description}
                </span>
              )}
            </div>

            <div style={{ display: "flex", gap: 6, paddingTop: 2 }}>
              <button
                type="button"
                onClick={() => {
                  onDirectionsTo(location);
                  onClosePopup();
                }}
                style={{
                  flex: 1,
                  padding: "5px 8px",
                  border: "none",
                  borderRadius: "var(--cn-radius-sm)",
                  background: "var(--cn-primary)",
                  color: "var(--cn-on-primary)",
                  fontFamily: "var(--cn-font)",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Directions to
              </button>
              <button
                type="button"
                onClick={() => {
                  onDirectionsFrom(location);
                  onClosePopup();
                }}
                style={{
                  flex: 1,
                  padding: "5px 8px",
                  border: "1px solid var(--cn-outline-variant)",
                  borderRadius: "var(--cn-radius-sm)",
                  background: "var(--cn-surface-low)",
                  color: "var(--cn-on-surface)",
                  fontFamily: "var(--cn-font)",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Start here
              </button>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export default function CampusMap({
  locations,
  allLocations,
  selectedLocation,
  isMobile = false,
  directionsOpen,
  origin,
  destination,
  onSelectLocation,
  onToggleDirections,
  onCloseDirections,
  onSetOrigin,
  onSetDestination,
  onSwapRoute,
  onClearRoute,
  onDirectionsTo,
  onDirectionsFrom,
}: {
  locations: Location[];
  allLocations: Location[];
  selectedLocation: Location | null;
  isMobile?: boolean;
  directionsOpen: boolean;
  origin: RoutePoint | null;
  destination: RoutePoint | null;
  onSelectLocation?: (loc: Location | null) => void;
  onToggleDirections: () => void;
  onCloseDirections: () => void;
  onSetOrigin: (point: RoutePoint | null) => void;
  onSetDestination: (point: RoutePoint | null) => void;
  onSwapRoute: () => void;
  onClearRoute: () => void;
  onDirectionsTo: (loc: Location) => void;
  onDirectionsFrom: (loc: Location) => void;
}) {
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [isRerouting, setIsRerouting] = useState(false);

  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [followUser, setFollowUser] = useState(false);

  const [quickOriginCoords, setQuickOriginCoords] = useState<[number, number] | null>(null);

  const [activePopupId, setActivePopupId] = useState<number | null>(null);
  const [legendCategory, setLegendCategory] = useState<string | null>(null);
  const [mapTypeId, setMapTypeId] = useState<"roadmap" | "hybrid">("roadmap");

  const watchIdRef = useRef<number | null>(null);
  const usingLowAccuracyRef = useRef<boolean>(false);
  const pendingFillTargetsRef = useRef<{
    origin?: boolean;
    destination?: boolean;
    quick?: boolean;
  }>({});
  const lastRerouteAtRef = useRef<number>(0);

  const routeRef = useRef<RouteResult | null>(null);
  const originRef = useRef<RoutePoint | null>(origin);
  const destinationRef = useRef<RoutePoint | null>(destination);
  const selectedLocationRef = useRef<Location | null>(selectedLocation);
  const quickOriginCoordsRef = useRef<[number, number] | null>(quickOriginCoords);

  useEffect(() => {
    routeRef.current = route;
    originRef.current = origin;
    destinationRef.current = destination;
    selectedLocationRef.current = selectedLocation;
    quickOriginCoordsRef.current = quickOriginCoords;
  });

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    usingLowAccuracyRef.current = false;
    pendingFillTargetsRef.current = {};
    setIsTracking(false);
    setIsLocatingGps(false);
    setFollowUser(false);
  }, []);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const handlePositionUpdate = useCallback(
    (pos: GeolocationPosition) => {
      const coords: [number, number] = [
        pos.coords.latitude,
        pos.coords.longitude,
      ];
      setUserLocation(coords);
      setIsLocatingGps(false);
      setGpsError(null);

      const pending = pendingFillTargetsRef.current;
      if (pending.origin || pending.destination || pending.quick) {
        const shouldFillOrigin = pending.origin;
        const shouldFillDest = pending.destination;
        const shouldFillQuick = pending.quick;
        pendingFillTargetsRef.current = {};

        if (shouldFillOrigin) {
          onSetOrigin({
            label: "My Location",
            lat: coords[0],
            lng: coords[1],
            isUserLocation: true,
          });
        }
        if (shouldFillDest) {
          onSetDestination({
            label: "My Location",
            lat: coords[0],
            lng: coords[1],
            isUserLocation: true,
          });
        }
        if (shouldFillQuick) {
          setQuickOriginCoords(coords);
        }
        return;
      }

      const currentRoute = routeRef.current;
      const curOrigin = originRef.current;
      const curDest = destinationRef.current;
      const curSelected = selectedLocationRef.current;
      const now = Date.now();

      // Reroute if destination itself is My Location and user moved > threshold
      if (curDest?.isUserLocation && curOrigin && !curOrigin.isUserLocation) {
        const moved = haversineMeters(
          { lat: coords[0], lng: coords[1] },
          { lat: curDest.lat, lng: curDest.lng }
        );
        if (
          moved > OFF_ROUTE_THRESHOLD_METERS &&
          now - lastRerouteAtRef.current >= REROUTE_COOLDOWN_MS
        ) {
          lastRerouteAtRef.current = now;
          setIsRerouting(true);
          onSetDestination({
            label: "My Location",
            lat: coords[0],
            lng: coords[1],
            isUserLocation: true,
          });
        }
        return;
      }

      // Check off-route when navigating from user's live location
      const isNavigatingFromUser =
        Boolean(curOrigin?.isUserLocation && curDest) ||
        (!curOrigin && !curDest && Boolean(curSelected && quickOriginCoordsRef.current));

      if (!isNavigatingFromUser || !currentRoute || currentRoute.path.length < 2) {
        return;
      }

      const targetCoords = curDest
        ? { lat: curDest.lat, lng: curDest.lng }
        : curSelected
          ? { lat: curSelected.lat, lng: curSelected.lng }
          : null;

      if (!targetCoords) return;

      const distToEnd = haversineMeters(
        { lat: coords[0], lng: coords[1] },
        targetCoords
      );
      if (distToEnd <= ARRIVAL_THRESHOLD_METERS) return;

      const progress = analyzeRouteProgress(
        { lat: coords[0], lng: coords[1] },
        currentRoute.path
      );

      if (
        progress.distanceFromPathMeters > OFF_ROUTE_THRESHOLD_METERS &&
        now - lastRerouteAtRef.current >= REROUTE_COOLDOWN_MS
      ) {
        lastRerouteAtRef.current = now;
        setIsRerouting(true);

        if (curOrigin?.isUserLocation) {
          onSetOrigin({
            label: "My Location",
            lat: coords[0],
            lng: coords[1],
            isUserLocation: true,
          });
        } else {
          setQuickOriginCoords(coords);
        }
      }
    },
    [onSetDestination, onSetOrigin]
  );

  const startWatch = useCallback(
    (initialHighAccuracy: boolean) => {
      const beginWatch = (highAccuracy: boolean) => {
        if (!navigator.geolocation) return;

        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }

        usingLowAccuracyRef.current = !highAccuracy;
        watchIdRef.current = navigator.geolocation.watchPosition(
          handlePositionUpdate,
          (err) => {
            if (err.code === err.PERMISSION_DENIED) {
              setGpsError("Location permission denied. Please allow location access.");
              stopTracking();
              return;
            }

            // On desktop/indoor browsers, high-accuracy GPS often times out or is unavailable:
            // fall back to network/Wi-Fi geolocation automatically.
            if (highAccuracy && !usingLowAccuracyRef.current) {
              beginWatch(false);
              return;
            }

            setIsLocatingGps(false);
            if (err.code === err.POSITION_UNAVAILABLE) {
              setGpsError("Unable to detect location. Please turn on device location.");
            } else if (err.code === err.TIMEOUT) {
              setGpsError("Location request timed out. Try again or check browser location settings.");
            } else {
              setGpsError("Unable to get current location.");
            }
          },
          highAccuracy
            ? { enableHighAccuracy: true, timeout: 12000, maximumAge: 5000 }
            : { enableHighAccuracy: false, timeout: 20000, maximumAge: 30000 }
        );
      };

      beginWatch(initialHighAccuracy);
    },
    [handlePositionUpdate, stopTracking]
  );

  const startLiveLocation = useCallback(
    (fillTarget: "origin" | "destination" | "quick" | null = null) => {
      if (!navigator.geolocation) {
        setGpsError("Geolocation is not supported by this browser.");
        return;
      }

      setGpsError(null);
      setFollowUser(true);

      if (userLocation) {
        if (fillTarget === "origin") {
          onSetOrigin({
            label: "My Location",
            lat: userLocation[0],
            lng: userLocation[1],
            isUserLocation: true,
          });
        } else if (fillTarget === "destination") {
          onSetDestination({
            label: "My Location",
            lat: userLocation[0],
            lng: userLocation[1],
            isUserLocation: true,
          });
        } else if (fillTarget === "quick") {
          setQuickOriginCoords(userLocation);
        }
      } else {
        if (fillTarget) {
          pendingFillTargetsRef.current[fillTarget] = true;
        }
        setIsLocatingGps(true);

        // Fast network/Wi-Fi initial fix so desktop/laptop browsers respond immediately
        navigator.geolocation.getCurrentPosition(
          handlePositionUpdate,
          () => {
            // High/low accuracy watchPosition handles errors and fallback
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
        );
      }

      if (watchIdRef.current === null) {
        setIsTracking(true);
        startWatch(true);
      }
    },
    [
      handlePositionUpdate,
      onSetDestination,
      onSetOrigin,
      startWatch,
      userLocation,
    ]
  );

  const effectiveStart = useMemo<[number, number] | null>(() => {
    if (origin) return [origin.lat, origin.lng];
    if (quickOriginCoords && selectedLocation) return quickOriginCoords;
    return null;
  }, [origin, quickOriginCoords, selectedLocation]);

  const effectiveEnd = useMemo<[number, number] | null>(() => {
    if (destination) return [destination.lat, destination.lng];
    if (origin) return null;
    if (selectedLocation) return [selectedLocation.lat, selectedLocation.lng];
    return null;
  }, [destination, origin, selectedLocation]);

  const hasActiveRoute = Boolean(effectiveStart && effectiveEnd);

  const liveProgress = useMemo(() => {
    if (!route || route.path.length === 0) {
      return {
        walkedPath: [],
        remainingPath: [],
        remainingDistanceMeters: 0,
        remainingDurationSeconds: 0,
        arrived: false,
      };
    }

    const trackingUserOrigin =
      Boolean(origin?.isUserLocation) ||
      (!origin && !destination && Boolean(quickOriginCoords && selectedLocation));

    if (!trackingUserOrigin || !userLocation) {
      return {
        walkedPath: [],
        remainingPath: route.path,
        remainingDistanceMeters: route.distanceMeters,
        remainingDurationSeconds: route.durationSeconds,
        arrived: false,
      };
    }

    const userPoint = { lat: userLocation[0], lng: userLocation[1] };
    const endPoint = effectiveEnd
      ? { lat: effectiveEnd[0], lng: effectiveEnd[1] }
      : route.path[route.path.length - 1];

    const distToEnd = haversineMeters(userPoint, endPoint);
    if (distToEnd <= ARRIVAL_THRESHOLD_METERS) {
      return {
        walkedPath: route.path,
        remainingPath: [],
        remainingDistanceMeters: 0,
        remainingDurationSeconds: 0,
        arrived: true,
      };
    }

    const progress = analyzeRouteProgress(userPoint, route.path);
    const ratio =
      route.distanceMeters > 0
        ? Math.min(1, progress.remainingDistanceMeters / route.distanceMeters)
        : 1;
    const remainingDurationSeconds =
      route.durationSeconds > 0
        ? Math.round(route.durationSeconds * ratio)
        : Math.round(progress.remainingDistanceMeters / (80 / 60));

    return {
      walkedPath: progress.walkedPath,
      remainingPath: progress.remainingPath,
      remainingDistanceMeters: progress.remainingDistanceMeters,
      remainingDurationSeconds,
      arrived: false,
    };
  }, [
    route,
    origin,
    destination,
    quickOriginCoords,
    selectedLocation,
    userLocation,
    effectiveEnd,
  ]);

  const handleRouteChange = useCallback((result: RouteResult | null) => {
    setRoute(result);
    setIsRerouting(false);
  }, []);

  const handleDirectionsToWithAutoOrigin = useCallback(
    (loc: Location) => {
      if (!origin && userLocation) {
        onSetOrigin({
          label: "My Location",
          lat: userLocation[0],
          lng: userLocation[1],
          isUserLocation: true,
        });
      }
      onDirectionsTo(loc);
    },
    [onDirectionsTo, onSetOrigin, origin, userLocation]
  );

  const walkingTime = liveProgress.arrived
    ? 0
    : liveProgress.remainingDurationSeconds > 0
      ? Math.max(1, Math.round(liveProgress.remainingDurationSeconds / 60))
      : liveProgress.remainingDistanceMeters > 0
        ? Math.max(1, Math.ceil(liveProgress.remainingDistanceMeters / 80))
        : 0;

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {/* Top-right floating map controls */}
      <div
        style={{
          position: "absolute",
          top: 10,
          right: isMobile ? 10 : 12,
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          gap: isMobile ? 5 : 6,
          flexWrap: isMobile ? "nowrap" : "wrap",
          justifyContent: "flex-end",
        }}
      >
        <button
          type="button"
          onClick={onToggleDirections}
          style={{
            padding: isMobile ? "7px 10px" : "8px 12px",
            background: directionsOpen
              ? "var(--cn-primary)"
              : "var(--cn-surface-white)",
            color: directionsOpen
              ? "var(--cn-on-primary)"
              : "var(--cn-on-surface)",
            border: directionsOpen
              ? "1px solid var(--cn-primary)"
              : "1px solid var(--cn-outline-variant)",
            borderRadius: "var(--cn-radius)",
            fontFamily: "var(--cn-font)",
            fontSize: isMobile ? 12 : 13,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(0,0,0,0.14)",
            whiteSpace: "nowrap",
          }}
        >
          {isMobile ? "🧭 Route" : "🧭 Directions"}
        </button>

        <button
          type="button"
          title={mapTypeId === "roadmap" ? "Satellite view" : "Map view"}
          onClick={() =>
            setMapTypeId((prev) => (prev === "roadmap" ? "hybrid" : "roadmap"))
          }
          style={{
            padding: isMobile ? "7px 9px" : "8px 12px",
            background: "var(--cn-surface-white)",
            color: "var(--cn-on-surface)",
            border: "1px solid var(--cn-outline-variant)",
            borderRadius: "var(--cn-radius)",
            fontFamily: "var(--cn-font)",
            fontSize: isMobile ? 12 : 13,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(0,0,0,0.14)",
            whiteSpace: "nowrap",
          }}
        >
          {isMobile
            ? mapTypeId === "roadmap"
              ? "🛰"
              : "🗺"
            : mapTypeId === "roadmap"
              ? "🛰 Satellite"
              : "🗺 Map"}
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button
            type="button"
            onClick={() =>
              startLiveLocation(
                directionsOpen && !origin
                  ? "origin"
                  : !directionsOpen && selectedLocation
                    ? "quick"
                    : null
              )
            }
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              padding: isMobile ? "7px 10px" : "8px 12px",
              background: isTracking ? "#15803d" : "var(--cn-primary)",
              color: "var(--cn-on-primary)",
              border: "none",
              borderRadius: "var(--cn-radius)",
              fontFamily: "var(--cn-font)",
              fontSize: isMobile ? 12 : 13,
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(0,0,0,0.18)",
              whiteSpace: "nowrap",
            }}
          >
            {isLocatingGps ? (
              <>
                <Loader2 size={14} className="cn-spin" />
                <span>{isMobile ? "GPS..." : "Locating..."}</span>
              </>
            ) : isTracking ? (
              isMobile ? "🟢 Live" : "🟢 Live GPS"
            ) : isMobile ? (
              "📍 GPS"
            ) : (
              "📍 My Location"
            )}
          </button>

          {isTracking && (
            <button
              type="button"
              title="Stop live GPS"
              onClick={stopTracking}
              style={{
                padding: isMobile ? "7px 8px" : "8px 10px",
                background: "var(--cn-surface-white)",
                color: "var(--cn-on-surface)",
                border: "1px solid var(--cn-outline-variant)",
                borderRadius: "var(--cn-radius)",
                fontFamily: "var(--cn-font)",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(0,0,0,0.14)",
              }}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Place-to-place Directions panel */}
      {directionsOpen && (
        <DirectionsPanel
          isMobile={isMobile}
          locations={allLocations}
          origin={origin}
          destination={destination}
          route={route}
          remainingDistanceMeters={liveProgress.remainingDistanceMeters}
          remainingDurationSeconds={liveProgress.remainingDurationSeconds}
          isLiveTracking={isTracking}
          isLocatingGps={isLocatingGps}
          gpsError={gpsError}
          isRerouting={isRerouting}
          arrived={liveProgress.arrived}
          loading={routeLoading}
          error={routeError}
          onSetOrigin={onSetOrigin}
          onSetDestination={onSetDestination}
          onUseMyLocationAsOrigin={() => startLiveLocation("origin")}
          onUseMyLocationAsDestination={() => startLiveLocation("destination")}
          onSwap={onSwapRoute}
          onClearRoute={() => {
            setQuickOriginCoords(null);
            onClearRoute();
          }}
          onClose={onCloseDirections}
        />
      )}

      {/* GPS error toast when Directions panel is closed */}
      {!directionsOpen && gpsError && (
        <div
          style={{
            position: "absolute",
            top: 56,
            right: 12,
            zIndex: 1050,
            maxWidth: 280,
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            borderRadius: "var(--cn-radius)",
            padding: "8px 12px",
            fontSize: 12,
            fontFamily: "var(--cn-font)",
            boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
          }}
        >
          {gpsError}
        </div>
      )}

      {/* Compact route info card when routing without Directions panel open */}
      {!directionsOpen && route && (route.distanceMeters > 0 || liveProgress.arrived) && (
        <div
          style={{
            position: "absolute",
            bottom: isMobile ? "calc(140px + env(safe-area-inset-bottom, 0px))" : 200,
            left: isMobile ? 12 : 16,
            zIndex: 1000,
            background: "var(--cn-surface-white)",
            border: "1px solid var(--cn-outline-variant)",
            borderRadius: "var(--cn-radius-md)",
            boxShadow: "0 4px 16px rgba(0,0,0,0.10)",
            padding: "12px 16px",
            minWidth: 185,
            fontFamily: "var(--cn-font)",
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.07em",
              textTransform: "uppercase",
              color: isRerouting
                ? "var(--cn-primary)"
                : liveProgress.arrived
                  ? "#15803d"
                  : "var(--cn-outline)",
              marginBottom: 8,
            }}
          >
            {isRerouting
              ? "Rerouting..."
              : liveProgress.arrived
                ? "Arrived!"
                : "Route info"}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 13, color: "var(--cn-on-surface-variant)" }}>
              📏{" "}
              <span style={{ fontWeight: 600, color: "var(--cn-on-surface)" }}>
                {liveProgress.remainingDistanceMeters < 1000
                  ? `${Math.round(liveProgress.remainingDistanceMeters)} m`
                  : `${(liveProgress.remainingDistanceMeters / 1000).toFixed(2)} km`}
              </span>
            </div>
            <div style={{ fontSize: 13, color: "var(--cn-on-surface-variant)" }}>
              🚶{" "}
              <span style={{ fontWeight: 600, color: "var(--cn-on-surface)" }}>
                {walkingTime} min
              </span>
            </div>
          </div>
        </div>
      )}

      {!apiKey ? (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            background: "var(--cn-surface-low)",
            fontFamily: "var(--cn-font)",
          }}
        >
          <div
            style={{
              maxWidth: 420,
              background: "var(--cn-surface-white)",
              border: "1px solid var(--cn-outline-variant)",
              borderRadius: "var(--cn-radius-md)",
              padding: "20px 24px",
              boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
            }}
          >
            <div
              style={{
                fontSize: 15,
                fontWeight: 700,
                color: "var(--cn-primary)",
                marginBottom: 8,
              }}
            >
              Google Maps API Key Required
            </div>
            <p
              style={{
                fontSize: 13,
                color: "var(--cn-on-surface-variant)",
                lineHeight: 1.5,
              }}
            >
              Add <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> to{" "}
              <code>.env.local</code> with the Maps JavaScript API enabled, then
              restart the dev server.
            </p>
          </div>
        </div>
      ) : (
        <APIProvider apiKey={apiKey}>
          <MapApiStatusOverlay />
          <Map
            defaultCenter={CAMPUS_CENTER}
            defaultZoom={17}
            maxZoom={19}
            mapTypeId={mapTypeId}
            styles={CLEAN_CAMPUS_MAP_STYLES}
            clickableIcons={false}
            gestureHandling="greedy"
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={false}
            cameraControl={false}
            rotateControl={false}
            zoomControl={true}
            zoomControlOptions={{ position: ControlPosition.LEFT_TOP }}
            style={{ width: "100%", height: "100%" }}
            onDragstart={() => setFollowUser(false)}
            onClick={() => {
              setActivePopupId(null);
              if (!directionsOpen) {
                onSelectLocation?.(null);
              }
            }}
          >
            <MapCameraController
              selectedLocation={selectedLocation}
              userLocation={userLocation}
              hasActiveRoute={hasActiveRoute}
              followUser={followUser}
            />

            <UserLocation userLocation={userLocation} />

            <RouteMachine
              start={effectiveStart}
              end={effectiveEnd}
              walkedPath={liveProgress.walkedPath}
              remainingPath={liveProgress.remainingPath}
              onRouteChange={handleRouteChange}
              onLoadingChange={setRouteLoading}
              onErrorChange={setRouteError}
            />

            {locations.map((loc) => {
              const isSelected =
                selectedLocation?.id === loc.id ||
                origin?.locationId === loc.id ||
                destination?.locationId === loc.id;
              const hasSelectionFocus = Boolean(
                selectedLocation || origin || destination
              );
              const isFaded =
                !isSelected &&
                (hasSelectionFocus ||
                  Boolean(legendCategory && loc.category !== legendCategory));

              return (
                <CampusLocationMarker
                  key={loc.id}
                  location={loc}
                  isSelected={isSelected}
                  isFaded={isFaded}
                  isPopupOpen={activePopupId === loc.id}
                  onOpenPopup={() => {
                    if (activePopupId === loc.id && selectedLocation?.id === loc.id) {
                      setActivePopupId(null);
                      onSelectLocation?.(null);
                    } else {
                      setActivePopupId(loc.id);
                      onSelectLocation?.(loc);
                    }
                  }}
                  onClosePopup={() => setActivePopupId(null)}
                  onDirectionsTo={handleDirectionsToWithAutoOrigin}
                  onDirectionsFrom={onDirectionsFrom}
                />
              );
            })}

            {origin && (
              <EndpointBadge
                point={
                  origin.isUserLocation && userLocation
                    ? { ...origin, lat: userLocation[0], lng: userLocation[1] }
                    : origin
                }
                badgeText="A"
                color="#16a34a"
              />
            )}
            {destination && (
              <EndpointBadge
                point={
                  destination.isUserLocation && userLocation
                    ? { ...destination, lat: userLocation[0], lng: userLocation[1] }
                    : destination
                }
                badgeText="B"
                color="#dc2626"
              />
            )}
          </Map>
        </APIProvider>
      )}

      <MapLegend
        isMobile={isMobile}
        hidden={isMobile && directionsOpen}
        selectedCategory={legendCategory}
        onSelectCategory={setLegendCategory}
      />
    </div>
  );
}
