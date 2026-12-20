import { useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { formatRupiahRb } from "../../data/mockGameState";

export function PhaseDock({
  player,
  disabled,
  animating,
  inJailChoice,
  lastEvent,
  onRollComplete,
  onPayJailFine,
  onWaitJail,
  onOpenTransaction,
}) {
  const [holding, setHolding] = useState(false);
  const [meter, setMeter] = useState(0);
  const rafRef = useRef(null);
  const dirRef = useRef(1);
  const holdingRef = useRef(false);
  const meterRef = useRef(0);

  useEffect(() => {
    holdingRef.current = holding;
  }, [holding]);

  useEffect(() => {
    meterRef.current = meter;
  }, [meter]);

  useEffect(() => {
    if (!holding) return;
    const step = () => {
      setMeter((prev) => {
        let next = prev + dirRef.current * 3.6;
        if (next >= 100) {
          next = 100;
          dirRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          dirRef.current = 1;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [holding]);

  const startHold = () => {
    if (disabled || holdingRef.current) return;
    setHolding(true);
  };

  const stopHold = () => {
    if (!holdingRef.current) return;
    setHolding(false);
    const value = meterRef.current;
    const isPerfect = value >= 69 && value <= 73;
    const dice = isPerfect ? 6 : Math.max(1, Math.ceil((value / 100) * 5));
    onRollComplete({ dice, isPerfect });
    setMeter(0);
  };

  useEffect(() => {
    const down = (e) => {
      if (e.code === "Space" && !e.repeat && !disabled) {
        e.preventDefault();
        startHold();
      }
    };
    const up = (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        stopHold();
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col md:flex-row items-center justify-between gap-4 rounded-2xl border-[3px] border-malam bg-krem p-3.5 md:px-5 text-malam shadow-[5px_5px_0_#1B1E2E]">
      {/* Left: Active player summary */}
      <div className="flex items-center gap-3 w-full md:w-auto">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-malam font-display text-sm font-bold text-malam"
          style={{ backgroundColor: player.color }}
        >
          {player.initials}
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-65">
            Giliran Aktif
          </p>
          <p className="font-bold text-sm leading-tight">
            {player.name} • {formatRupiahRb(player.cash)}
          </p>
        </div>
      </div>

      {/* Middle: Short phase / last event message */}
      <div className="grid w-full flex-1 grid-cols-2 gap-1.5 md:max-w-xs">
        {[["transfer", "Kirim / Minta"], ["swap", "Tukar Tanah"], ["mortgage", "Gadai"], ["redeem", "Tebus Gadai"]].map(([type, label]) => (
          <button key={type} type="button" disabled={disabled || inJailChoice || holding} onClick={() => onOpenTransaction(type)} className="rounded-lg border-2 border-malam bg-white px-2 py-1.5 text-xs font-bold disabled:opacity-40">{label}</button>
        ))}
      </div>

      {/* Right: Jail action OR Timing Gauge + Roll Button */}
      {inJailChoice ? (
        <div className="flex w-full md:w-72 gap-2">
          <button
            type="button"
            disabled={player.cash < 100}
            onClick={onPayJailFine}
            className="flex-1 rounded-xl border-2 border-malam bg-madu py-2.5 px-3 text-xs font-extrabold uppercase shadow-[0_3px_0_#1B1E2E] active:translate-y-0.5 disabled:opacity-45"
          >
            Bayar Rp100rb
          </button>
          <button
            type="button"
            onClick={onWaitJail}
            className="flex-1 rounded-xl border-2 border-malam bg-krem py-2.5 px-3 text-xs font-extrabold uppercase shadow-[0_3px_0_#1B1E2E] active:translate-y-0.5"
          >
            Tunggu 1 Giliran
          </button>
        </div>
      ) : (
        <div className="flex w-full md:w-72 flex-col gap-2">
          <div className="relative h-5 w-full overflow-hidden rounded-lg border-2 border-malam bg-malam/10 flex">
            {["bg-cabai", "bg-orange-400", "bg-madu", "bg-tosca", "bg-neon"].map((color, index) => (
              <div
                key={index}
                className={`h-full flex-1 ${color} flex items-center justify-center text-[9px] font-extrabold text-malam`}
              >
                {index + 1}
              </div>
            ))}

            <div className="absolute top-0 bottom-0 left-[69%] w-[4%] border-x-2 border-malam bg-white/75 flex items-center justify-center">
              <Star className="h-3 w-3 fill-malam text-malam" />
            </div>

            <div
              className="absolute top-0 bottom-0 w-1.5 bg-malam transition-none"
              style={{ left: `calc(${meter}% - 3px)` }}
            />
          </div>

          <button
            type="button"
            disabled={disabled}
            onMouseDown={startHold}
            onMouseUp={stopHold}
            onMouseLeave={stopHold}
            onTouchStart={(e) => {
              e.preventDefault();
              startHold();
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              stopHold();
            }}
            className="w-full rounded-xl border-2 border-malam bg-madu py-2.5 px-4 text-sm font-extrabold uppercase tracking-wide text-malam shadow-[0_3px_0_#1B1E2E] active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-50"
          >
            {animating
              ? "Dadu & Bidak Bergerak..."
              : disabled
              ? "Menunggu Keputusan..."
              : holding
              ? "Lepas Sekarang!"
              : "Tahan Untuk Kocok"}
          </button>
        </div>
      )}
    </div>
  );
}
