"use client";

import { useEffect, useState } from "react";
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
import { MarkerIcon } from "./MarkerIcon";
import MapLegend from "./MapLegend";
import UserLocation from "./UserLocation";

const CAMPUS_CENTER = { lat: 8.563532, lng: 76.88798 };

function MapCameraController({
  selectedLocation,
  userLocation,
}: {
  selectedLocation: Location | null;
  userLocation: [number, number] | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedLocation) return;
    map.panTo({ lat: selectedLocation.lat, lng: selectedLocation.lng });
    map.setZoom(18);
  }, [map, selectedLocation]);

  useEffect(() => {
    if (!map || !userLocation) return;
    map.panTo({ lat: userLocation[0], lng: userLocation[1] });
    map.setZoom(17);
  }, [map, userLocation]);

  return null;
}

function CampusLocationMarker({
  location,
  isSelected,
  isPopupOpen,
  onOpenPopup,
  onClosePopup,
}: {
  location: Location;
  isSelected: boolean;
  isPopupOpen: boolean;
  onOpenPopup: () => void;
  onClosePopup: () => void;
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
              maxWidth: 220,
              color: "var(--cn-on-surface)",
            }}
          >
            <strong style={{ display: "block", fontSize: 13, marginBottom: 2 }}>
              {location.name}
            </strong>
            {location.description && (
              <span style={{ fontSize: 12, color: "var(--cn-on-surface-variant)" }}>
                {location.description}
              </span>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export default function CampusMap({
  locations,
  selectedLocation,
}: {
  locations: Location[];
  selectedLocation: Location | null;
}) {
  const [distance, setDistance] = useState(0);
  const [time, setTime] = useState(0);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [activePopupId, setActivePopupId] = useState<number | null>(null);
  const [mapTypeId, setMapTypeId] = useState<"roadmap" | "hybrid">("roadmap");

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
  const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";
  const walkingTime = time > 0 ? Math.ceil(time / 60) : Math.ceil(distance / 80);

  const getLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
      },
      (err) => {
        switch (err.code) {
          case err.PERMISSION_DENIED:
            alert("Please allow location permission.");
            break;
          case err.POSITION_UNAVAILABLE:
            alert("Please turn ON GPS/Location.");
            break;
          case err.TIMEOUT:
            alert("Location request timed out.");
            break;
          default:
            alert("Unable to get location.");
        }
      },
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }
    );
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {/* Top-right floating map controls */}
      <div
        style={{
          position: "absolute",
          top: 10,
          right: 16,
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <button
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

        <button
          onClick={getLocation}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 14px",
            background: "var(--cn-primary)",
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
          onMouseEnter={(e) =>
            (e.currentTarget.style.background = "var(--cn-primary-container)")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.background = "var(--cn-primary)")
          }
        >
          📍 My Location
        </button>
      </div>

      {/* Route info card */}
      {distance > 0 && (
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
            minWidth: 180,
            fontFamily: "var(--cn-font)",
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.07em",
              textTransform: "uppercase",
              color: "var(--cn-outline)",
              marginBottom: 8,
            }}
          >
            Route info
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 13, color: "var(--cn-on-surface-variant)" }}>
              📏{" "}
              <span style={{ fontWeight: 600, color: "var(--cn-on-surface)" }}>
                {(distance / 1000).toFixed(2)} km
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
              <code>.env.local</code> with the Maps JavaScript API and Directions
              API enabled, then restart the dev server.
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
            onClick={() => setActivePopupId(null)}
          >
            <MapCameraController
              selectedLocation={selectedLocation}
              userLocation={userLocation}
            />

            <UserLocation userLocation={userLocation} />

            <RouteMachine
              start={userLocation}
              end={
                selectedLocation
                  ? [selectedLocation.lat, selectedLocation.lng]
                  : null
              }
              setDistance={setDistance}
              setTime={setTime}
            />

            {locations.map((loc) => (
              <CampusLocationMarker
                key={loc.id}
                location={loc}
                isSelected={selectedLocation?.id === loc.id}
                isPopupOpen={activePopupId === loc.id}
                onOpenPopup={() =>
                  setActivePopupId((prev) => (prev === loc.id ? null : loc.id))
                }
                onClosePopup={() => setActivePopupId(null)}
              />
            ))}
          </Map>
        </APIProvider>
      )}

      <MapLegend />
    </div>
  );
}
