export function Sparkline({ values, tone = "var(--color-tech, #22d3ee)", className = "" }) {
  if (!values || values.length < 2) return null;

  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;

  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * 100,
    38 - ((v - min) / span) * 34,
  ]);

  const line = pts.map(([x, y], i) => (i ? `L${x},${y}` : `M${x},${y}`)).join(" ");

  return (
    <svg
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      className={`mt-6 block h-24 w-full ${className}`}
      role="img"
      aria-label={`Tendencia de ventas: ${values.length} puntos`}
    >
      <path
        d={`${line} L100,40 L0,40 Z`}
        fill={tone}
        fillOpacity=".14"
      />
      <path d={line} fill="none" stroke={tone} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
