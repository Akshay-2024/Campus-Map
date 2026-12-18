"use client";

import type { ComponentType } from "react";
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

export function MarkerIcon({
  category,
  selected = false,
}: {
  category: string;
  selected?: boolean;
}) {
  const { Icon, color } = CATEGORY_STYLES[category] ?? {
    Icon: MapPin,
    color: "#6b7280",
  };

  return (
    <div
      style={{
        background: color,
        width: 40,
        height: 40,
        borderRadius: "50%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        border: selected ? "3px solid #facc15" : "3px solid white",
        boxShadow: selected
          ? "0 0 0 4px rgba(37, 99, 235, 0.35), 0 4px 12px rgba(0, 0, 0, 0.35)"
          : "0 2px 8px rgba(0, 0, 0, 0.3)",
        cursor: "pointer",
        transform: selected ? "scale(1.12)" : "scale(1)",
        transition: "transform 0.15s ease, box-shadow 0.15s ease",
      }}
    >
      <Icon size={20} color="white" />
    </div>
  );
}
