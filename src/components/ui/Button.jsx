const VARIANTS = {
  primary:
    "bg-neon text-malam hover:brightness-105 active:translate-y-0.5 shadow-lg shadow-neon/20",
  secondary:
    "bg-krem/10 text-krem border border-krem/20 hover:bg-krem/20 active:translate-y-0.5",
  ghost:
    "text-krem/75 hover:text-krem hover:bg-krem/10",
  danger:
    "bg-cabai/20 text-cabai border border-cabai/40 hover:bg-cabai/30",
};

export function Button({
  children,
  variant = "primary",
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-tosca disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
