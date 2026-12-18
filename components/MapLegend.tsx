"use client";

import { useState } from "react";

const LEGEND_ITEMS = [
  "🎓 Department",
  "📚 Library",
  "🚌 Transport",
  "🛏 Hostel",
  "🍴 Food",
  "🏥 Hospital",
  "🏢 Building",
  "🖶 Service",
  "🌲 Park",
  "📍 Others",
];

export default function MapLegend({
  isMobile = false,
  hidden = false,
}: {
  isMobile?: boolean;
  hidden?: boolean;
}) {
  const [open, setOpen] = useState(false);

  if (hidden) return null;

  if (isMobile) {
    return (
      <div
        style={{
          position: "absolute",
          bottom: "calc(140px + env(safe-area-inset-bottom, 0px))",
          right: 12,
          zIndex: 450,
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
              padding: "10px 12px",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "6px 12px",
              fontSize: 11,
              fontWeight: 500,
              color: "var(--cn-on-surface-variant)",
            }}
          >
            {LEGEND_ITEMS.map((item) => (
              <div key={item} style={{ whiteSpace: "nowrap" }}>
                {item}
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "7px 11px",
            background: open ? "var(--cn-primary)" : "var(--cn-surface-white)",
            color: open ? "var(--cn-on-primary)" : "var(--cn-on-surface)",
            border: open
              ? "1px solid var(--cn-primary)"
              : "1px solid var(--cn-outline-variant)",
            borderRadius: 999,
            fontFamily: "var(--cn-font)",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 2px 10px rgba(0,0,0,0.14)",
          }}
        >
          <span>{open ? "✕ Close" : "🏷️ Legend"}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        bottom: 40,
        right: 16,
        zIndex: 1000,
        background: "var(--cn-surface-white)",
        border: "1px solid var(--cn-outline-variant)",
        borderRadius: "var(--cn-radius-md)",
        boxShadow: "0 2px 12px rgba(0,0,0,0.10)",
        padding: "10px 14px",
        display: "flex",
        flexDirection: "column",
        gap: 6,
        fontFamily: "var(--cn-font)",
        fontSize: 12,
        fontWeight: 500,
        color: "var(--cn-on-surface-variant)",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: "var(--cn-outline)",
          marginBottom: 2,
        }}
      >
        Legend
      </div>
      {LEGEND_ITEMS.map((item) => (
        <div key={item} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {item}
        </div>
      ))}
    </div>
  );
}
