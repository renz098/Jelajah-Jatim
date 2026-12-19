const ICONS = {
  soundHoreg: (
    <>
      <path d="M3 9v6h4l5 4V5L7 9H3Z" />
      <path d="M16 9a5 5 0 0 1 0 6M18.5 6.5a9 9 0 0 1 0 11" />
    </>
  ),
  ormas: (
    <>
      <path d="M12 3 19 6v5c0 4.5-3 7.5-7 10-4-2.5-7-5.5-7-10V6l7-3Z" />
      <path d="M9 12h6M12 9v6" />
    </>
  ),
  parkingLiar: (
    <>
      <path d="m8 3-4 18h16L16 3H8Z" />
      <path d="M8 8h8M7 14h10" />
      <path d="M12 5v1" />
    </>
  ),
};

const LABELS = {
  soundHoreg: "Sound Horeg",
  ormas: "Pos jaga fiktif",
  parkingLiar: "Parkir liar",
};

export function EventBadge({ kind, className = "" }) {
  const icon = ICONS[kind];
  if (!icon) return null;

  return (
    <span
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/30 bg-current/10 ${className}`}
      role="img"
      aria-label={LABELS[kind]}
      title={LABELS[kind]}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        {icon}
      </svg>
    </span>
  );
}
