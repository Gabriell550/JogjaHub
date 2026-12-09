"use client";

import { useId, useState } from "react";

export type ChartMode = "area" | "bar";

interface TenantStatChartProps {
  labels: readonly string[];
  values: readonly number[];
  formatValue: (value: number) => string;
  mode?: ChartMode;
  height?: number;
  accentColor?: string;
  masked?: boolean;
  ariaLabel: string;
}

const VIEWBOX_WIDTH = 640;

function buildSmoothCurve(
  values: readonly number[],
  width: number,
  height: number,
  padX: number,
  padTop: number,
  padBottom: number,
) {
  const maxVal = Math.max(...values, 0);
  const usableHeight = Math.max(height - padTop - padBottom, 20);
  const baseline = height - padBottom;
  const count = values.length;

  const coords = values.map((val, index) => {
    const x =
      count === 1
        ? width / 2
        : padX + (index * (width - padX * 2)) / (count - 1);
    const ratio = maxVal > 0 ? val / maxVal : 0;
    const y = baseline - ratio * usableHeight;
    return { x, y, value: val };
  });

  if (coords.length === 0) {
    return { line: "", area: "", coords, baseline };
  }
  if (coords.length === 1) {
    const only = coords[0];
    return {
      line: `M${padX} ${only.y} L${width - padX} ${only.y}`,
      area: `M${padX} ${only.y} L${width - padX} ${only.y} L${width - padX} ${baseline} L${padX} ${baseline} Z`,
      coords,
      baseline,
    };
  }

  let line = `M${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const start = coords[i];
    const end = coords[i + 1];
    const before = coords[i - 1] ?? start;
    const after = coords[i + 2] ?? end;
    const outX = start.x + (end.x - before.x) / 6;
    const outY = Math.min(baseline, Math.max(padTop, start.y + (end.y - before.y) / 6));
    const inX = end.x - (after.x - start.x) / 6;
    const inY = Math.min(baseline, Math.max(padTop, end.y - (after.y - start.y) / 6));
    line += ` C${outX.toFixed(1)} ${outY.toFixed(1)} ${inX.toFixed(1)} ${inY.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  }

  const first = coords[0];
  const last = coords[coords.length - 1];
  const area = `${line} L${last.x.toFixed(1)} ${baseline} L${first.x.toFixed(1)} ${baseline} Z`;

  return { line, area, coords, baseline };
}

export function TenantStatChart({
  labels,
  values,
  formatValue,
  mode = "area",
  height = 196,
  accentColor = "#A04100",
  masked = false,
  ariaLabel,
}: TenantStatChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradientId = `tenant-chart-grad-${rawId}`;

  const padX = 24;
  const padTop = 18;
  const padBottom = 14;
  const maxVal = Math.max(...values, 0);
  const { line, area, coords, baseline } = buildSmoothCurve(
    values,
    VIEWBOX_WIDTH,
    height,
    padX,
    padTop,
    padBottom,
  );

  const activeIndex = hoveredIndex !== null && hoveredIndex < values.length ? hoveredIndex : null;
  const activeCoord = activeIndex !== null ? coords[activeIndex] : null;
  const activeLabel = activeIndex !== null ? labels[activeIndex] : null;
  const activeValue = activeIndex !== null ? values[activeIndex] : null;

  return (
    <div className="space-y-2.5" onMouseLeave={() => setHoveredIndex(null)}>
      {/* Live inspection bar */}
      <div className="flex min-h-6 items-center justify-between gap-2 text-xs text-[#5A4136]">
        {activeLabel !== null && activeValue !== null ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF0E5] px-2.5 py-0.5 font-semibold text-[#7B3200]">
            <span>{activeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-bold">
              {masked ? "••••••" : formatValue(activeValue)}
            </span>
          </span>
        ) : (
          <span className="text-[11px] text-[#5A4136]">
            {maxVal === 0
              ? "Belum ada aktivitas tercatat pada periode ini."
              : "Arahkan kursor ke titik grafik untuk melihat detail tiap rentang."}
          </span>
        )}
        {maxVal > 0 ? (
          <span className="hidden tabular-nums text-[11px] text-[#5A4136] sm:inline">
            Puncak: {masked ? "••••••" : formatValue(maxVal)}
          </span>
        ) : null}
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${VIEWBOX_WIDTH} ${height}`}
          role="img"
          aria-label={ariaLabel}
          className="h-44 w-full overflow-visible sm:h-52"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.24" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal subtle reference lines */}
          {[0.25, 0.5, 0.75, 1].map((fraction) => {
            const y = padTop + (1 - fraction) * (height - padTop - padBottom);
            return (
              <line
                key={fraction}
                x1={padX}
                x2={VIEWBOX_WIDTH - padX}
                y1={y}
                y2={y}
                stroke="#E8D5C8"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
            );
          })}
          <line
            x1={padX}
            x2={VIEWBOX_WIDTH - padX}
            y1={baseline}
            y2={baseline}
            stroke="#E2BFB0"
            strokeWidth="1.2"
          />

          {mode === "area" ? (
            <>
              {area ? <path d={area} fill={`url(#${gradientId})`} /> : null}
              {line ? (
                <path
                  d={line}
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}
              {activeCoord ? (
                <line
                  x1={activeCoord.x}
                  x2={activeCoord.x}
                  y1={padTop}
                  y2={baseline}
                  stroke={accentColor}
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              ) : null}
              {coords.map((coord, index) => {
                const isActive = index === activeIndex || (activeIndex === null && index === coords.length - 1);
                return (
                  <g key={`${labels[index]}-${index}`}>
                    <circle
                      cx={coord.x}
                      cy={coord.y}
                      r={isActive ? 5 : 3}
                      fill={isActive ? accentColor : "#FFFCF8"}
                      stroke={accentColor}
                      strokeWidth={isActive ? 2.5 : 1.75}
                    />
                    <rect
                      x={coord.x - Math.max(18, (VIEWBOX_WIDTH - padX * 2) / (coords.length * 2))}
                      y={0}
                      width={Math.max(36, (VIEWBOX_WIDTH - padX * 2) / Math.max(coords.length, 1))}
                      height={height}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(index)}
                    />
                  </g>
                );
              })}
            </>
          ) : (
            coords.map((coord, index) => {
              const slotWidth = (VIEWBOX_WIDTH - padX * 2) / Math.max(coords.length, 1);
              const barWidth = Math.min(34, Math.max(12, slotWidth * 0.52));
              const barHeight = Math.max(4, baseline - coord.y);
              const isActive = index === activeIndex;
              return (
                <g
                  key={`${labels[index]}-${index}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(index)}
                >
                  <rect
                    x={coord.x - barWidth / 2}
                    y={baseline - barHeight}
                    width={barWidth}
                    height={barHeight}
                    rx={6}
                    fill={isActive ? accentColor : "#FF6B00"}
                    fillOpacity={coord.value === 0 ? 0.16 : isActive ? 1 : 0.78}
                  />
                  <rect
                    x={coord.x - slotWidth / 2}
                    y={0}
                    width={slotWidth}
                    height={height}
                    fill="transparent"
                  />
                </g>
              );
            })
          )}
        </svg>
      </div>

      {/* X-Axis Labels (keyboard focusable for accessible data inspection) */}
      <div
        className="grid gap-1 text-center"
        style={{ gridTemplateColumns: `repeat(${Math.max(labels.length, 1)}, minmax(0, 1fr))` }}
      >
        {labels.map((label, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={`${label}-${index}`}
              type="button"
              onMouseEnter={() => setHoveredIndex(index)}
              onFocus={() => setHoveredIndex(index)}
              className={`truncate rounded-md px-1 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#A04100] ${
                isActive
                  ? "bg-[#FFF0E5] font-bold text-[#A04100]"
                  : "text-[#5A4136] hover:text-[#121C2A]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
