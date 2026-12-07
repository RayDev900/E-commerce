
const MESSAGES = [
  "Envío gratis en compras desde $5,000",
  "Garantía integral de 3 años",
  "Showroom físico y tienda online",
];

export default function InfiniteS() {
  return (
    <div className="w-full overflow-hidden bg-dark py-2.5 text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-slate-300">
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
        {[0, 1, 2, 3].map((copy) => (
          <div
            key={copy}
            className="flex shrink-0 items-center gap-7 pr-7"
            aria-hidden={copy !== 0}
          >
            {MESSAGES.map((message, index) => (
              <span key={index} className="flex items-center gap-7">
                <span className={index === 1 ? "text-tech" : ""}>{message}</span>
                <span aria-hidden className="text-slate-600">•</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
