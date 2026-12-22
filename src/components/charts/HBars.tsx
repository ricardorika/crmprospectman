import type { ReactNode } from "react";

export interface HBarRow { key: string; label: ReactNode; value: number; title: string }

/** Single-series horizontal bars: identity lives in the row label, never in color. Value at the bar tip. */
export function HBars({ rows, format = (n) => String(n) }: { rows: HBarRow[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="hbars" role="table">
      {rows.map((r) => (
        <div className="hbar" role="row" key={r.key} title={r.title}>
          <div className="hbar-label" role="rowheader">{r.label}</div>
          <div className="hbar-track" role="cell">
            <i style={{ width: `${(r.value / max) * 100}%` }} />
            <span className="hbar-val">{format(r.value)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
