"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  APIProvider,
  AdvancedMarker,
  ControlPosition,
  InfoWindow,
  Map,
  useAdvancedMarkerRef,
  useMap,
} from "@vis.gl/react-google-maps";
import RouteMachine from "./RouteMachine";
import { Location } from "../types/location";
import type { RoutePoint, RouteResult } from "../types/route";
import { analyzeRouteProgress, haversineMeters } from "../lib/geo";
import { MarkerIcon } from "./MarkerIcon";
import MapLegend from "./MapLegend";
import UserLocation from "./UserLocation";
import DirectionsPanel from "./DirectionsPanel";

const CAMPUS_CENTER = { lat: 8.563532, lng: 76.88798 };
const OFF_ROUTE_THRESHOLD_METERS = 25;
const REROUTE_COOLDOWN_MS = 8000;
const ARRIVAL_THRESHOLD_METERS = 20;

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
  return (
    <AdvancedMarker
      position={{ lat: point.lat, lng: point.lng }}
      anchorLeft="-50%"
      anchorTop="-140%"
      zIndex={200}
      title={`${badgeText}: ${point.label}`}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          padding: "3px 8px",
          background: color,
          color: "#ffffff",
          border: "2px solid #ffffff",
          borderRadius: 999,
          fontFamily: "var(--cn-font)",
          fontSize: 11,
          fontWeight: 700,
          boxShadow: "0 2px 8px rgba(0,0,0,0.32)",
          whiteSpace: "nowrap",
        }}
      >
        <span>{badgeText}</span>
        <span style={{ maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis" }}>
          {point.label}
        </span>
      </div>
    </AdvancedMarker>
  );
}

function CampusLocationMarker({
  location,
  isSelected,
  isPopupOpen,
  onOpenPopup,
  onClosePopup,
  onDirectionsTo,
  onDirectionsFrom,
}: {
  location: Location;
  isSelected: boolean;
  isPopupOpen: boolean;
  onOpenPopup: () => void;
  onClosePopup: () => void;
  onDirectionsTo: (loc: Location) => void;
  onDirectionsFrom: (loc: Location) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: location.lat, lng: location.lng }}
        anchorLeft="-50%"
        anchorTop="-50%"
        title={location.name}
        zIndex={isSelected ? 50 : 1}
        onClick={onOpenPopup}
      >
        <MarkerIcon category={location.category} selected={isSelected} />
      </AdvancedMarker>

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
  directionsOpen,
  origin,
  destination,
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
  directionsOpen: boolean;
  origin: RoutePoint | null;
  destination: RoutePoint | null;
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
  const [followUser, setFollowUser] = useState(false);

  // Quick-route snapshot of user coordinates when routing to selectedLocation without explicit origin
  const [quickOriginCoords, setQuickOriginCoords] = useState<[number, number] | null>(null);

  const [activePopupId, setActivePopupId] = useState<number | null>(null);
  const [mapTypeId, setMapTypeId] = useState<"roadmap" | "hybrid">("roadmap");

  const watchIdRef = useRef<number | null>(null);
  const pendingGpsFillRef = useRef<"origin" | "destination" | "quick" | null>(null);
  const lastRerouteAtRef = useRef<number>(0);

  // Latest state refs for geolocation watchPosition callback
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
  const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTracking(false);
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

      const pending = pendingGpsFillRef.current;
      if (pending === "origin") {
        pendingGpsFillRef.current = null;
        onSetOrigin({
          label: "My Location",
          lat: coords[0],
          lng: coords[1],
          isUserLocation: true,
        });
        return;
      }
      if (pending === "destination") {
        pendingGpsFillRef.current = null;
        onSetDestination({
          label: "My Location",
          lat: coords[0],
          lng: coords[1],
          isUserLocation: true,
        });
        return;
      }
      if (pending === "quick") {
        pendingGpsFillRef.current = null;
        setQuickOriginCoords(coords);
        return;
      }

      const currentRoute = routeRef.current;
      const curOrigin = originRef.current;
      const curDest = destinationRef.current;
      const curSelected = selectedLocationRef.current;
      const now = Date.now();

      // Reroute if destination itself is My Location and user walked > threshold
      if (curDest?.isUserLocation && curOrigin) {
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

  const startLiveLocation = useCallback(
    (fillTarget: "origin" | "destination" | "quick" | null = null) => {
      if (!navigator.geolocation) {
        alert("Geolocation is not supported.");
        return;
      }

      if (fillTarget) {
        pendingGpsFillRef.current = fillTarget;
      }

      // If we already have a position and watchPosition is active, apply immediately
      if (userLocation && fillTarget) {
        pendingGpsFillRef.current = null;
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
      }

      setFollowUser(true);

      if (watchIdRef.current !== null) return;

      setIsTracking(true);
      watchIdRef.current = navigator.geolocation.watchPosition(
        handlePositionUpdate,
        (err) => {
          switch (err.code) {
            case err.PERMISSION_DENIED:
              alert("Please allow location permission.");
              stopTracking();
              break;
            case err.POSITION_UNAVAILABLE:
              alert("Please turn ON GPS/Location.");
              break;
            case err.TIMEOUT:
              break;
            default:
              alert("Unable to get location.");
          }
        },
        { enableHighAccuracy: true, timeout: 30000, maximumAge: 2000 }
      );
    },
    [handlePositionUpdate, onSetDestination, onSetOrigin, stopTracking, userLocation]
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
          right: 12,
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          gap: 6,
          flexWrap: "wrap",
          justifyContent: "flex-end",
        }}
      >
        <button
          type="button"
          onClick={onToggleDirections}
          style={{
            padding: "8px 12px",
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
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(0,0,0,0.14)",
            whiteSpace: "nowrap",
          }}
        >
          🧭 Directions
        </button>

        <button
          type="button"
          onClick={() =>
            setMapTypeId((prev) => (prev === "roadmap" ? "hybrid" : "roadmap"))
          }
          style={{
            padding: "8px 12px",
            background: "var(--cn-surface-white)",
            color: "var(--cn-on-surface)",
            border: "1px solid var(--cn-outline-variant)",
            borderRadius: "var(--cn-radius)",
            fontFamily: "var(--cn-font)",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(0,0,0,0.14)",
            whiteSpace: "nowrap",
          }}
        >
          {mapTypeId === "roadmap" ? "🛰 Satellite" : "🗺 Map"}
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
              gap: 6,
              padding: "8px 12px",
              background: isTracking ? "#15803d" : "var(--cn-primary)",
              color: "var(--cn-on-primary)",
              border: "none",
              borderRadius: "var(--cn-radius)",
              fontFamily: "var(--cn-font)",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(0,0,0,0.18)",
              whiteSpace: "nowrap",
            }}
          >
            {isTracking ? "🟢 Live GPS" : "📍 My Location"}
          </button>

          {isTracking && (
            <button
              type="button"
              title="Stop live GPS"
              onClick={stopTracking}
              style={{
                padding: "8px 10px",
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
        <div
          style={{
            position: "absolute",
            top: 56,
            left: 50,
            right: 12,
            maxWidth: 340,
            zIndex: 1050,
          }}
        >
          <DirectionsPanel
            locations={allLocations}
            origin={origin}
            destination={destination}
            route={route}
            remainingDistanceMeters={liveProgress.remainingDistanceMeters}
            remainingDurationSeconds={liveProgress.remainingDurationSeconds}
            isLiveTracking={isTracking}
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
        </div>
      )}

      {/* Compact route info card when routing without Directions panel open */}
      {!directionsOpen && route && (route.distanceMeters > 0 || liveProgress.arrived) && (
        <div
          style={{
            position: "absolute",
            bottom: 200,
            left: 16,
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
          <Map
            defaultCenter={CAMPUS_CENTER}
            defaultZoom={17}
            maxZoom={19}
            mapId={mapId}
            mapTypeId={mapTypeId}
            gestureHandling="greedy"
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={false}
            zoomControl={true}
            zoomControlOptions={{ position: ControlPosition.LEFT_TOP }}
            style={{ width: "100%", height: "100%" }}
            onDragstart={() => setFollowUser(false)}
            onClick={() => setActivePopupId(null)}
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

            {locations.map((loc) => (
              <CampusLocationMarker
                key={loc.id}
                location={loc}
                isSelected={
                  selectedLocation?.id === loc.id ||
                  origin?.locationId === loc.id ||
                  destination?.locationId === loc.id
                }
                isPopupOpen={activePopupId === loc.id}
                onOpenPopup={() =>
                  setActivePopupId((prev) => (prev === loc.id ? null : loc.id))
                }
                onClosePopup={() => setActivePopupId(null)}
                onDirectionsTo={handleDirectionsToWithAutoOrigin}
                onDirectionsFrom={onDirectionsFrom}
              />
            ))}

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

      <MapLegend />
    </div>
  );
}
