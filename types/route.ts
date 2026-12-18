import type { LatLngPoint } from "../lib/geo";

export type RouteStep = {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
};

export type RouteResult = {
  distanceMeters: number;
  durationSeconds: number;
  steps: RouteStep[];
  path: LatLngPoint[];
};

export type RoutePoint = {
  label: string;
  lat: number;
  lng: number;
  locationId?: number;
  isUserLocation?: boolean;
};
