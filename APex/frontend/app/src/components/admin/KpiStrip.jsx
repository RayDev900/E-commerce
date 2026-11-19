import { useState, useEffect } from "react";

function useCountUp(target, duration = 1100) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || target === 0) {
      setValue(target);
      return;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

export function KpiStrip({ items }) {
  return (
    <dl className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
      {items.map((item) => (
        <div key={item.label} className="p-4">
          <dt className="text-xs text-muted">{item.label}</dt>
          <dd className="mt-1 text-2xl font-extrabold tabular-nums text-ink">
            {item.formatter ? item.formatter(item.value) : item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
