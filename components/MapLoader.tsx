"use client";

export default function MapLoader({
  label = "Loading campus map...",
  sublabel,
}: {
  label?: string;
  sublabel?: string;
}) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 1100,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        background: "rgba(249, 249, 255, 0.92)",
        backdropFilter: "blur(4px)",
        fontFamily: "var(--cn-font)",
        padding: 24,
        textAlign: "center",
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          border: "3px solid var(--cn-secondary-container)",
          borderTopColor: "var(--cn-primary)",
          animation: "cnSpin 0.8s linear infinite",
        }}
      />
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: "var(--cn-primary)",
        }}
      >
        {label}
      </div>
      {sublabel && (
        <div
          style={{
            fontSize: 12,
            color: "var(--cn-on-surface-variant)",
          }}
        >
          {sublabel}
        </div>
      )}
    </div>
  );
}

