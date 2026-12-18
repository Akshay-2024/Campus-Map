"use client";

import { useState } from "react";

const LEGEND_ITEMS = [
  { category: "Department", icon: "🎓", label: "Department" },
  { category: "Library", icon: "📚", label: "Library" },
  { category: "Transport", icon: "🚌", label: "Transport" },
  { category: "Hostel", icon: "🛏", label: "Hostel" },
  { category: "Food", icon: "🍴", label: "Food" },
  { category: "Hospital", icon: "🏥", label: "Hospital" },
  { category: "Building", icon: "🏢", label: "Building" },
  { category: "Service", icon: "🖶", label: "Service" },
  { category: "Park", icon: "🌲", label: "Park" },
  { category: "Others", icon: "📍", label: "Others" },
];

export default function MapLegend({
  isMobile = false,
  hidden = false,
  selectedCategory = null,
  onSelectCategory,
}: {
  isMobile?: boolean;
  hidden?: boolean;
  selectedCategory?: string | null;
  onSelectCategory?: (category: string | null) => void;
}) {
  const [open, setOpen] = useState(false);

  if (hidden) return null;

  const activeItem = selectedCategory
    ? LEGEND_ITEMS.find((item) => item.category === selectedCategory)
    : null;

  const handleItemClick = (category: string) => {
    if (!onSelectCategory) return;
    onSelectCategory(selectedCategory === category ? null : category);
  };

  return (
    <div
      style={{
        position: "absolute",
        bottom: isMobile
          ? "calc(140px + env(safe-area-inset-bottom, 0px))"
          : 36,
        right: isMobile ? 12 : 16,
        zIndex: isMobile ? 450 : 1000,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 8,
        fontFamily: "var(--cn-font)",
      }}
    >
      {open && (
        <div
          style={{
            background: "var(--cn-surface-white)",
            border: "1px solid var(--cn-outline-variant)",
            borderRadius: "var(--cn-radius-md)",
            boxShadow: "0 6px 20px rgba(0,0,0,0.14)",
            padding: isMobile ? "10px 10px" : "10px 12px",
            display: "flex",
            flexDirection: "column",
            gap: 8,
            minWidth: isMobile ? 210 : 175,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              padding: "0 2px",
            }}
          >
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "var(--cn-outline)",
              }}
            >
              Legend
            </span>
            {selectedCategory && onSelectCategory && (
              <button
                type="button"
                onClick={() => onSelectCategory(null)}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "var(--cn-primary)",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "var(--cn-font)",
                  padding: 0,
                }}
              >
                Show all
              </button>
            )}
          </div>

          <div
            style={{
              display: isMobile ? "grid" : "flex",
              gridTemplateColumns: isMobile ? "1fr 1fr" : undefined,
              flexDirection: isMobile ? undefined : "column",
              gap: isMobile ? 6 : 4,
            }}
          >
            {LEGEND_ITEMS.map((item) => {
              const isSelected = selectedCategory === item.category;
              const isFaded = Boolean(selectedCategory && !isSelected);

              return (
                <button
                  key={item.category}
                  type="button"
                  onClick={() => handleItemClick(item.category)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    width: "100%",
                    textAlign: "left",
                    padding: isMobile ? "5px 8px" : "5px 9px",
                    borderRadius: "var(--cn-radius-sm)",
                    border: isSelected
                      ? "1px solid var(--cn-primary-container)"
                      : "1px solid transparent",
                    background: isSelected
                      ? "rgba(0, 63, 135, 0.10)"
                      : "var(--cn-surface-low)",
                    color: isSelected
                      ? "var(--cn-primary)"
                      : "var(--cn-on-surface-variant)",
                    fontFamily: "var(--cn-font)",
                    fontSize: isMobile ? 11 : 12,
                    fontWeight: isSelected ? 700 : 500,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    opacity: isFaded ? 0.5 : 1,
                    transition: "opacity 0.18s ease, background 0.15s ease, border-color 0.15s ease",
                  }}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {activeItem && !open && onSelectCategory && (
          <button
            type="button"
            title="Clear legend filter"
            onClick={() => onSelectCategory(null)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: isMobile ? "7px 9px" : "8px 10px",
              background: "var(--cn-surface-white)",
              color: "var(--cn-on-surface-variant)",
              border: "1px solid var(--cn-outline-variant)",
              borderRadius: 999,
              fontFamily: "var(--cn-font)",
              fontSize: isMobile ? 11 : 12,
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: "0 2px 10px rgba(0,0,0,0.14)",
            }}
          >
            ✕ Reset
          </button>
        )}

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: isMobile ? "7px 11px" : "8px 13px",
            background:
              open || activeItem ? "var(--cn-primary)" : "var(--cn-surface-white)",
            color:
              open || activeItem ? "var(--cn-on-primary)" : "var(--cn-on-surface)",
            border:
              open || activeItem
                ? "1px solid var(--cn-primary)"
                : "1px solid var(--cn-outline-variant)",
            borderRadius: 999,
            fontFamily: "var(--cn-font)",
            fontSize: isMobile ? 12 : 13,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 2px 10px rgba(0,0,0,0.14)",
          }}
        >
          <span>
            {open
              ? "✕ Close"
              : activeItem
                ? `${activeItem.icon} ${activeItem.label}`
                : "🏷️ Legend"}
          </span>
        </button>
      </div>
    </div>
  );
}
