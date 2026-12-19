/**
 * ERP brand mark: three stacked platforms (violet, indigo, teal), the parts of the business layered
 * into one system. Each layer has a lit top face and a darker front edge.
 */
export function LogoMark({ className = "size-8", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {/* bottom layer: teal */}
      <path d="M32 38 58 47 32 58 6 47Z" fill="#14b8a6" />
      <path d="M6 47v3l26 11 26-11v-3L32 58Z" fill="#0f766e" />
      {/* middle layer: indigo */}
      <path d="M32 24 58 33 32 44 6 33Z" fill="#6366f1" />
      <path d="M6 33v3l26 11 26-11v-3L32 44Z" fill="#4338ca" />
      {/* top layer: violet */}
      <path d="M32 9 58 18 32 29 6 18Z" fill="#a78bfa" />
      <path d="M6 18v3l26 11 26-11v-3L32 29Z" fill="#7c3aed" />
    </svg>
  );
}

/** Mark plus "ERP" wordmark. */
export function Logo({ className = "", markClassName = "size-8", textClassName = "text-lg" }: { className?: string; markClassName?: string; textClassName?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <LogoMark className={`${markClassName} shrink-0`} />
      <span className={`font-bold tracking-tight text-slate-900 ${textClassName}`}>
        ERP
      </span>
    </span>
  );
}
