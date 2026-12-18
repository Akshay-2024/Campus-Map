"use client";

import { useState } from "react";
import {
  InfoWindow,
  Marker,
  useApiIsLoaded,
  useMarkerRef,
} from "@vis.gl/react-google-maps";
import { getUserLocationIconUrl } from "./MarkerIcon";

type Props = {
  userLocation: [number, number] | null;
};

export default function UserLocation({ userLocation }: Props) {
  const isLoaded = useApiIsLoaded();
  const [markerRef, marker] = useMarkerRef();
  const [infoOpen, setInfoOpen] = useState(false);

  if (!userLocation || !isLoaded) return null;

  return (
    <>
      <Marker
        ref={markerRef}
        position={{ lat: userLocation[0], lng: userLocation[1] }}
        title="You are here"
        zIndex={999}
        icon={{
          url: getUserLocationIconUrl(),
          scaledSize: new google.maps.Size(28, 28),
          anchor: new google.maps.Point(14, 14),
        }}
        onClick={() => setInfoOpen((prev) => !prev)}
      />

      {infoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
          <div style={{ fontFamily: "var(--cn-font)", fontSize: 13, fontWeight: 600 }}>
            📍 You are here
          </div>
        </InfoWindow>
      )}
    </>
  );
}
