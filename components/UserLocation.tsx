"use client";

import { useState } from "react";
import {
  AdvancedMarker,
  InfoWindow,
  useAdvancedMarkerRef,
} from "@vis.gl/react-google-maps";

type Props = {
  userLocation: [number, number] | null;
};

export default function UserLocation({ userLocation }: Props) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(false);

  if (!userLocation) return null;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: userLocation[0], lng: userLocation[1] }}
        anchorLeft="-50%"
        anchorTop="-50%"
        zIndex={999}
        title="You are here"
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <div
          style={{
            width: 18,
            height: 18,
            background: "#2563eb",
            border: "4px solid white",
            borderRadius: "50%",
            boxShadow: "0 0 10px rgba(0, 0, 0, 0.4)",
            cursor: "pointer",
          }}
        />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div style={{ fontFamily: "var(--cn-font)", fontSize: 13, fontWeight: 600 }}>
            📍 You are here
          </div>
        </InfoWindow>
      )}
    </>
  );
}
