"use client";

import type { ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  GraduationCap,
  LibraryBig,
  Bus,
  Bed,
  UtensilsCrossed,
  MapPin,
  Building,
  Printer,
  TreePine,
  Hospital,
  DoorOpen,
  Car,
} from "lucide-react";

type CategoryVisual = {
  Icon: ComponentType<{ size?: number; color?: string }>;
  color: string;
};

const CATEGORY_STYLES: Record<string, CategoryVisual> = {
  Department: { Icon: GraduationCap, color: "#2563eb" },
  Library: { Icon: LibraryBig, color: "#9333ea" },
  Transport: { Icon: Bus, color: "#16a34a" },
  Hostel: { Icon: Bed, color: "#db2777" },
  Food: { Icon: UtensilsCrossed, color: "#ea580c" },
  Hospital: { Icon: Hospital, color: "#ef4444" },
  Building: { Icon: Building, color: "#b8b803" },
  Service: { Icon: Printer, color: "#000000" },
  Park: { Icon: TreePine, color: "#22c55e" },
  Gate: { Icon: DoorOpen, color: "#0f766e" },
  Parking: { Icon: Car, color: "#475569" },
};

const iconUrlCache = new Map<string, string>();

export function getMarkerIconUrl(
  category: string,
  selected = false,
  faded = false
): string {
  const key = `${category}:${selected ? "1" : "0"}:${faded ? "1" : "0"}`;
  const cached = iconUrlCache.get(key);
  if (cached) return cached;

  const { Icon, color } = CATEGORY_STYLES[category] ?? {
    Icon: MapPin,
    color: "#6b7280",
  };

  const innerSvg = renderToStaticMarkup(<Icon size={20} color="white" />);
  const stroke = selected ? "#facc15" : "#ffffff";
  const ring = selected
    ? `<circle cx="23" cy="23" r="22" fill="rgba(37, 99, 235, 0.28)"/>`
    : "";
  const groupOpacity = faded ? ` opacity="0.5"` : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="46" height="46" viewBox="0 0 46 46">
    <g${groupOpacity}>
      ${ring}
      <circle cx="23" cy="23" r="18" fill="${color}" stroke="${stroke}" stroke-width="3"/>
      <g transform="translate(13, 13)">${innerSvg}</g>
    </g>
  </svg>`;

  const url = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  iconUrlCache.set(key, url);
  return url;
}

export function getEndpointBadgeUrl(badgeText: string, color: string): string {
  const key = `badge:${badgeText}:${color}`;
  const cached = iconUrlCache.get(key);
  if (cached) return cached;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
    <circle cx="14" cy="14" r="12" fill="${color}" stroke="#ffffff" stroke-width="2.5"/>
    <text x="14" y="18" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700">${badgeText}</text>
  </svg>`;

  const url = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  iconUrlCache.set(key, url);
  return url;
}

export function getUserLocationIconUrl(): string {
  const key = "user-location";
  const cached = iconUrlCache.get(key);
  if (cached) return cached;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
    <circle cx="14" cy="14" r="13" fill="rgba(37, 99, 235, 0.2)"/>
    <circle cx="14" cy="14" r="8" fill="#2563eb" stroke="#ffffff" stroke-width="3"/>
  </svg>`;

  const url = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  iconUrlCache.set(key, url);
  return url;
}
