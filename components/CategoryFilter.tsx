"use client";

import { useState } from "react";

type Props = {
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
};

const categories = [
  "All",
  "Department",
  "Library",
  "Transport",
  "Hostel",
  "Food",
  "Hospital",
  "Gate",
  "Building",
  "Service",
  "Park",
  "Others",
];

const INITIAL_COUNT = 5;

export default function CategoryFilter({
  selectedCategory,
  setSelectedCategory,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  const baseVisible = expanded ? categories : categories.slice(0, INITIAL_COUNT);
  const visibleCategories =
    !expanded && !baseVisible.includes(selectedCategory)
      ? [...baseVisible, selectedCategory]
      : baseVisible;

  const hiddenCount = categories.length - visibleCategories.length;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {visibleCategories.map((cat) => {
        const active = selectedCategory === cat;
        return (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            style={{
              padding: "5px 10px",
              borderRadius: "var(--cn-radius-sm)",
              border: active
                ? "1px solid var(--cn-primary-container)"
                : "1px solid var(--cn-outline-variant)",
              background: active
                ? "var(--cn-primary)"
                : "var(--cn-surface-white)",
              color: active
                ? "var(--cn-on-primary)"
                : "var(--cn-on-surface-variant)",
              fontFamily: "var(--cn-font)",
              fontSize: 12,
              fontWeight: active ? 600 : 500,
              cursor: "pointer",
              transition: "all 0.12s",
              letterSpacing: "0.01em",
            }}
          >
            {cat}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        style={{
          padding: "5px 10px",
          borderRadius: "var(--cn-radius-sm)",
          border: "1px dashed var(--cn-outline-variant)",
          background: "var(--cn-surface-low)",
          color: "var(--cn-primary)",
          fontFamily: "var(--cn-font)",
          fontSize: 12,
          fontWeight: 600,
          cursor: "pointer",
          transition: "all 0.12s",
          letterSpacing: "0.01em",
        }}
      >
        {expanded ? "Show less" : `Show all (+${hiddenCount})`}
      </button>
    </div>
  );
}