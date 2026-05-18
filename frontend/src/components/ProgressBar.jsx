import React from "react";

export function ProgressBar({ value, max = 100, color = "#4F46E5", testid }) {
  const pct = Math.min(100, Math.max(0, (value / Math.max(max, 1)) * 100));
  return (
    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden" data-testid={testid}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
}
