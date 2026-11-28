/** Símbolo + nome. A gota usa a cor primária do tema, o traçado a cor sobre a primária. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <path
          d="M32 4C32 4 12 27 12 41a20 20 0 0 0 40 0C52 27 32 4 32 4Z"
          className="fill-primary"
        />
        <polyline
          points="19,43 26,43 30,35 35,50 39,40 45,40"
          fill="none"
          className="stroke-on-primary"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-display text-xl leading-none">
        <b className="font-bold">Glico</b>
        <span className="text-primary">App</span>
      </span>
    </span>
  );
}
