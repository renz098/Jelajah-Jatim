export function NightAlleyPreview() {
  return (
    <div className="relative flex items-center justify-center p-6 md:p-10">
      {/* Warm ambient glow */}
      <div className="absolute h-72 w-72 rounded-full bg-neon/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-6 right-16 h-48 w-48 rounded-full bg-tosca/15 blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-lg rounded-3xl border border-krem/15 bg-gradient-to-b from-senja/90 to-malam p-6 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between text-[11px] text-krem/50 mb-4">
          <span className="uppercase tracking-widest text-tosca font-semibold">
            Pratinjau Suasana
          </span>
          <span>Gang Sudut • 02:14 WIB</span>
        </div>

        {/* Original stylized SVG night stall diorama */}
        <svg
          viewBox="0 0 400 280"
          className="w-full h-auto animate-float-slow"
          aria-label="Ilustrasi suasana gerobak Kedai Malam"
        >
          {/* Sky stars */}
          <circle cx="48" cy="36" r="2" fill="#F7F1E3" opacity="0.6" />
          <circle cx="115" cy="24" r="1.5" fill="#F7F1E3" opacity="0.4" />
          <circle cx="290" cy="40" r="2" fill="#F4C95D" opacity="0.7" />
          <circle cx="348" cy="28" r="1.5" fill="#F7F1E3" opacity="0.5" />

          {/* Moon */}
          <circle cx="330" cy="64" r="18" fill="#F4C95D" opacity="0.85" />
          <circle cx="338" cy="58" r="16" fill="#252940" />

          {/* Distant buildings */}
          <rect x="24" y="96" width="68" height="128" rx="4" fill="#1F2337" />
          <rect x="100" y="72" width="54" height="152" rx="4" fill="#23283F" />
          <rect x="256" y="84" width="60" height="140" rx="4" fill="#1F2337" />
          <rect x="324" y="106" width="52" height="118" rx="4" fill="#23283F" />

          {/* Warm windows */}
          <rect x="38" y="114" width="12" height="16" rx="2" fill="#F4C95D" opacity="0.4" />
          <rect x="62" y="114" width="12" height="16" rx="2" fill="#FF8A3D" opacity="0.5" />
          <rect x="114" y="92" width="12" height="16" rx="2" fill="#2EC4B6" opacity="0.35" />
          <rect x="272" y="104" width="12" height="16" rx="2" fill="#F4C95D" opacity="0.45" />

          {/* Ground / road */}
          <rect x="0" y="218" width="400" height="62" fill="#151824" />
          <line x1="20" y1="246" x2="380" y2="246" stroke="#F7F1E3" strokeWidth="2" strokeDasharray="14 14" opacity="0.15" />

          {/* Lantern wire */}
          <path d="M 30 120 Q 200 148 370 116" fill="none" stroke="#F7F1E3" strokeWidth="1.5" opacity="0.25" />
          <circle cx="95" cy="133" r="6" fill="#FF8A3D" className="animate-lantern" />
          <circle cx="200" cy="138" r="6" fill="#F4C95D" className="animate-lantern" />
          <circle cx="305" cy="128" r="6" fill="#2EC4B6" className="animate-lantern" />

          {/* Stall steam */}
          <path d="M172 150 Q168 136 175 124" stroke="#F7F1E3" strokeWidth="3" strokeLinecap="round" fill="none" className="animate-steam" />
          <path d="M202 146 Q208 130 200 118" stroke="#F7F1E3" strokeWidth="3" strokeLinecap="round" fill="none" className="animate-steam" style={{ animationDelay: "1.1s" }} />
          <path d="M228 152 Q224 138 232 128" stroke="#F7F1E3" strokeWidth="2.5" strokeLinecap="round" fill="none" className="animate-steam" style={{ animationDelay: "2.2s" }} />

          {/* Stall body */}
          <rect x="130" y="160" width="140" height="64" rx="8" fill="#2B314A" stroke="#F7F1E3" strokeWidth="2.5" opacity="0.95" />
          <rect x="142" y="172" width="116" height="24" rx="4" fill="#1B1E2E" />
          <rect x="150" y="182" width="28" height="10" rx="2" fill="#FF8A3D" opacity="0.85" />
          <rect x="186" y="179" width="24" height="13" rx="2" fill="#F4C95D" opacity="0.85" />
          <rect x="218" y="183" width="32" height="9" rx="2" fill="#2EC4B6" opacity="0.85" />

          {/* Awning roof */}
          <path d="M118 162 L134 138 H266 L282 162 Z" fill="#FF8A3D" />
          <path d="M148 162 L156 138 H178 L174 162 Z" fill="#F7F1E3" opacity="0.85" />
          <path d="M198 162 L200 138 H222 L224 162 Z" fill="#F7F1E3" opacity="0.85" />

          {/* Neon sign */}
          <rect x="146" y="102" width="108" height="26" rx="6" fill="#1B1E2E" stroke="#2EC4B6" strokeWidth="2" />
          <text
            x="200"
            y="119"
            textAnchor="middle"
            fill="#F7F1E3"
            fontSize="11"
            fontWeight="700"
            fontFamily="Space Grotesk, sans-serif"
          >
            BUKA 24 JAM
          </text>

          {/* Wheels & stools */}
          <circle cx="154" cy="226" r="10" fill="#1B1E2E" stroke="#F7F1E3" strokeWidth="2.5" />
          <circle cx="246" cy="226" r="10" fill="#1B1E2E" stroke="#F7F1E3" strokeWidth="2.5" />
          <rect x="92" y="206" width="20" height="16" rx="3" fill="#2EC4B6" opacity="0.7" />
          <rect x="288" y="206" width="20" height="16" rx="3" fill="#F4C95D" opacity="0.7" />
        </svg>
      </div>
    </div>
  );
}
