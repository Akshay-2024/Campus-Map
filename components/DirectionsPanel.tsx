"use client";

import { useState } from "react";
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Footprints,
  Loader2,
  LocateFixed,
  Navigation,
  RefreshCw,
  X,
} from "lucide-react";
import type { Location } from "../types/location";
import type { RoutePoint, RouteResult } from "../types/route";

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

function PlacePicker({
  placeholder,
  badgeColor,
  badgeText,
  value,
  locations,
  onSelectLocation,
  onSelectUserLocation,
  onClear,
}: {
  placeholder: string;
  badgeColor: string;
  badgeText: string;
  value: RoutePoint | null;
  locations: Location[];
  onSelectLocation: (loc: Location) => void;
  onSelectUserLocation: () => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = locations.filter((loc) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      loc.name.toLowerCase().includes(q) ||
      loc.category.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ position: "relative" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: "var(--cn-surface-low)",
          border: open
            ? "1px solid var(--cn-primary-container)"
            : "1px solid var(--cn-outline-variant)",
          borderRadius: "var(--cn-radius)",
          padding: "6px 8px",
        }}
      >
        <span
          style={{
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: badgeColor,
            color: "#ffffff",
            fontSize: 11,
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {badgeText}
        </span>

        <input
          type="text"
          value={open ? query : value?.label ?? ""}
          placeholder={placeholder}
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onBlur={() => {
            setTimeout(() => {
              setOpen(false);
              setQuery("");
            }, 160);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          style={{
            flex: 1,
            minWidth: 0,
            border: "none",
            outline: "none",
            background: "transparent",
            fontFamily: "var(--cn-font)",
            fontSize: 13,
            fontWeight: 500,
            color: "var(--cn-on-surface)",
          }}
        />

        {value && (
          <button
            type="button"
            title="Clear"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onClear();
              setQuery("");
            }}
            style={{
              border: "none",
              background: "transparent",
              color: "var(--cn-outline)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              padding: 2,
            }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            maxHeight: 210,
            overflowY: "auto",
            background: "var(--cn-surface-white)",
            border: "1px solid var(--cn-outline-variant)",
            borderRadius: "var(--cn-radius)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.14)",
            zIndex: 1200,
          }}
        >
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onSelectUserLocation();
              setOpen(false);
              setQuery("");
            }}
            style={{
              width: "100%",
              textAlign: "left",
              padding: "8px 10px",
              border: "none",
              borderBottom: "1px solid var(--cn-surface-high)",
              background: "var(--cn-surface-low)",
              color: "var(--cn-primary)",
              fontFamily: "var(--cn-font)",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <LocateFixed size={14} />
            My Current Location (Live GPS)
          </button>

          {filtered.length === 0 ? (
            <div
              style={{
                padding: "10px 12px",
                fontSize: 12,
                color: "var(--cn-outline)",
                fontFamily: "var(--cn-font)",
              }}
            >
              No matching places
            </div>
          ) : (
            filtered.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelectLocation(loc);
                  setOpen(false);
                  setQuery("");
                }}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "8px 10px",
                  border: "none",
                  borderBottom: "1px solid var(--cn-surface-low)",
                  background: "transparent",
                  cursor: "pointer",
                  fontFamily: "var(--cn-font)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 500,
                    color: "var(--cn-on-surface)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {loc.name}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: "var(--cn-tertiary-container)",
                    background: "rgba(5,99,100,0.08)",
                    padding: "2px 6px",
                    borderRadius: "var(--cn-radius-sm)",
                    flexShrink: 0,
                  }}
                >
                  {loc.category}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function DirectionsPanel({
  isMobile = false,
  locations,
  origin,
  destination,
  route,
  remainingDistanceMeters,
  remainingDurationSeconds,
  isLiveTracking,
  isLocatingGps,
  gpsError,
  isRerouting,
  arrived,
  loading,
  error,
  onSetOrigin,
  onSetDestination,
  onUseMyLocationAsOrigin,
  onUseMyLocationAsDestination,
  onSwap,
  onClearRoute,
  onClose,
}: {
  isMobile?: boolean;
  locations: Location[];
  origin: RoutePoint | null;
  destination: RoutePoint | null;
  route: RouteResult | null;
  remainingDistanceMeters: number;
  remainingDurationSeconds: number;
  isLiveTracking: boolean;
  isLocatingGps: boolean;
  gpsError: string | null;
  isRerouting: boolean;
  arrived: boolean;
  loading: boolean;
  error: string | null;
  onSetOrigin: (point: RoutePoint | null) => void;
  onSetDestination: (point: RoutePoint | null) => void;
  onUseMyLocationAsOrigin: () => void;
  onUseMyLocationAsDestination: () => void;
  onSwap: () => void;
  onClearRoute: () => void;
  onClose: () => void;
}) {
  const [stepsExpanded, setStepsExpanded] = useState(!isMobile);

  const displayDistance =
    route && (origin?.isUserLocation || isLiveTracking)
      ? remainingDistanceMeters
      : route?.distanceMeters ?? 0;

  const displayDurationSeconds =
    route && (origin?.isUserLocation || isLiveTracking)
      ? remainingDurationSeconds
      : route?.durationSeconds ?? 0;

  const walkingMinutes = arrived
    ? 0
    : displayDurationSeconds > 0
      ? Math.max(1, Math.round(displayDurationSeconds / 60))
      : displayDistance > 0
        ? Math.max(1, Math.ceil(displayDistance / 80))
        : 0;

  const inputContent = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: isMobile ? 8 : 10,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            fontWeight: 700,
            color: "var(--cn-primary)",
          }}
        >
          <Navigation size={15} />
          <span>Directions</span>
          {isLiveTracking && (origin?.isUserLocation || destination?.isUserLocation) && (
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                padding: "2px 6px",
                borderRadius: 999,
                background: "rgba(22, 163, 74, 0.12)",
                color: "#15803d",
              }}
            >
              LIVE
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {(origin || destination) && (
            <button
              type="button"
              onClick={onClearRoute}
              style={{
                border: "none",
                background: "var(--cn-surface-container)",
                color: "var(--cn-on-surface-variant)",
                borderRadius: "var(--cn-radius-sm)",
                padding: "3px 8px",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "var(--cn-font)",
              }}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            title="Close directions"
            onClick={onClose}
            style={{
              width: 24,
              height: 24,
              border: "none",
              background: "var(--cn-surface-container)",
              color: "var(--cn-on-surface-variant)",
              borderRadius: "var(--cn-radius-sm)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Origin + Swap + Destination */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <PlacePicker
            placeholder="Choose starting place..."
            badgeColor="#16a34a"
            badgeText="A"
            value={origin}
            locations={locations}
            onSelectUserLocation={onUseMyLocationAsOrigin}
            onSelectLocation={(loc) =>
              onSetOrigin({
                label: loc.name,
                lat: loc.lat,
                lng: loc.lng,
                locationId: loc.id,
              })
            }
            onClear={() => onSetOrigin(null)}
          />

          <PlacePicker
            placeholder="Choose destination..."
            badgeColor="#dc2626"
            badgeText="B"
            value={destination}
            locations={locations}
            onSelectUserLocation={onUseMyLocationAsDestination}
            onSelectLocation={(loc) =>
              onSetDestination({
                label: loc.name,
                lat: loc.lat,
                lng: loc.lng,
                locationId: loc.id,
              })
            }
            onClear={() => onSetDestination(null)}
          />
        </div>

        <button
          type="button"
          title="Swap start and destination"
          disabled={!origin && !destination}
          onClick={onSwap}
          style={{
            width: 32,
            height: 32,
            borderRadius: "var(--cn-radius)",
            border: "1px solid var(--cn-outline-variant)",
            background: "var(--cn-surface-low)",
            color:
              origin || destination
                ? "var(--cn-primary)"
                : "var(--cn-outline-variant)",
            cursor: origin || destination ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <ArrowUpDown size={15} />
        </button>
      </div>

      {/* Quick 1-tap start from My Location when destination is set without origin */}
      {!origin && destination && !destination.isUserLocation && (
        <button
          type="button"
          onClick={onUseMyLocationAsOrigin}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            padding: "7px 10px",
            borderRadius: "var(--cn-radius)",
            border: "1px solid var(--cn-primary-container)",
            background: "rgba(0, 63, 135, 0.06)",
            color: "var(--cn-primary)",
            fontFamily: "var(--cn-font)",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <LocateFixed size={14} />
          Walk from My Current Location
        </button>
      )}

      {/* GPS locating / error banners */}
      {isLocatingGps && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            color: "var(--cn-primary)",
            padding: "2px 2px",
          }}
        >
          <LocateFixed size={13} />
          <Loader2 size={13} className="cn-spin" />
          <span>Getting your current location...</span>
        </div>
      )}

      {gpsError && (
        <div
          style={{
            fontSize: 12,
            color: "#b91c1c",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: "var(--cn-radius-sm)",
            padding: "8px 10px",
          }}
        >
          {gpsError}
        </div>
      )}
    </div>
  );

  const hasSummarySection = Boolean(loading || isRerouting || arrived || error || route);

  const summaryContent = hasSummarySection && (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      {(loading || isRerouting) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            color: "var(--cn-primary)",
            padding: "2px",
          }}
        >
          <RefreshCw size={13} />
          <Loader2 size={13} className="cn-spin" />
          <span>{isRerouting ? "Path changed — rerouting..." : "Finding walking path..."}</span>
        </div>
      )}

      {arrived && !loading && (
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: "#15803d",
            background: "rgba(22, 163, 74, 0.12)",
            border: "1px solid rgba(22, 163, 74, 0.25)",
            borderRadius: "var(--cn-radius-sm)",
            padding: "8px 10px",
          }}
        >
          You have arrived at {destination?.label ?? "your destination"}!
        </div>
      )}

      {error && (
        <div
          style={{
            fontSize: 12,
            color: "#b91c1c",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: "var(--cn-radius-sm)",
            padding: "8px 10px",
          }}
        >
          {error}
        </div>
      )}

      {!loading && !error && route && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              background: "var(--cn-surface-low)",
              borderRadius: "var(--cn-radius)",
              padding: "8px 10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 13,
                  fontWeight: 700,
                  color: "var(--cn-primary)",
                }}
              >
                <Footprints size={15} />
                {arrived ? "0 min" : `${walkingMinutes} min`}
              </span>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--cn-on-surface-variant)",
                }}
              >
                ({formatDistance(arrived ? 0 : displayDistance)} left)
              </span>
            </div>

            {route.steps.length > 0 && (
              <button
                type="button"
                onClick={() => setStepsExpanded((prev) => !prev)}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "var(--cn-primary)",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 3,
                  fontFamily: "var(--cn-font)",
                }}
              >
                {stepsExpanded ? "Hide steps" : `Steps (${route.steps.length})`}
                {stepsExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            )}
          </div>

          {stepsExpanded && route.steps.length > 0 && (
            <ol
              style={{
                maxHeight: isMobile ? 140 : 160,
                overflowY: "auto",
                margin: 0,
                paddingLeft: 18,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                fontSize: 12,
                color: "var(--cn-on-surface-variant)",
                lineHeight: 1.4,
              }}
            >
              {route.steps.map((step, idx) => (
                <li key={idx}>
                  <span style={{ color: "var(--cn-on-surface)" }}>
                    {step.instruction}
                  </span>
                  {step.distanceMeters > 0 && (
                    <span
                      style={{
                        marginLeft: 6,
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--cn-outline)",
                      }}
                    >
                      · {formatDistance(step.distanceMeters)}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );

  // Mobile: split into top From/To bar and bottom route summary above the tab bar
  if (isMobile) {
    return (
      <>
        <div
          style={{
            position: "absolute",
            top: 52,
            left: 10,
            right: 10,
            zIndex: 1050,
            background: "var(--cn-surface-white)",
            border: "1px solid var(--cn-outline-variant)",
            borderRadius: "var(--cn-radius-md)",
            boxShadow: "0 8px 28px rgba(0,0,0,0.14)",
            padding: "10px 12px",
            fontFamily: "var(--cn-font)",
          }}
        >
          {inputContent}
        </div>

        {summaryContent && (
          <div
            style={{
              position: "absolute",
              bottom: "calc(70px + env(safe-area-inset-bottom, 0px))",
              left: 10,
              right: 10,
              zIndex: 1050,
              background: "var(--cn-surface-white)",
              border: "1px solid var(--cn-outline-variant)",
              borderRadius: "var(--cn-radius-md)",
              boxShadow: "0 6px 24px rgba(0,0,0,0.16)",
              padding: "10px 12px",
              fontFamily: "var(--cn-font)",
            }}
          >
            {summaryContent}
          </div>
        )}
      </>
    );
  }

  // Desktop: single unified card under zoom controls
  return (
    <div
      style={{
        position: "absolute",
        top: 56,
        left: 50,
        right: 12,
        maxWidth: 340,
        zIndex: 1050,
        background: "var(--cn-surface-white)",
        border: "1px solid var(--cn-outline-variant)",
        borderRadius: "var(--cn-radius-md)",
        boxShadow: "0 8px 28px rgba(0,0,0,0.14)",
        padding: "12px 14px",
        fontFamily: "var(--cn-font)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      {inputContent}
      {summaryContent && (
        <div
          style={{
            borderTop: "1px solid var(--cn-surface-high)",
            paddingTop: 8,
          }}
        >
          {summaryContent}
        </div>
      )}
    </div>
  );
}
