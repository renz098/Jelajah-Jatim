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
        let next = prev + dirRef.current * 2.2;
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
    const isPerfect = value >= 62 && value <= 78;
    const dice = isPerfect ? 6 : Math.max(1, Math.ceil((value / 100) * 6));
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
      <div className="hidden lg:block flex-1 border-x-2 border-malam/15 px-4 text-xs">
        {lastEvent ? (
          <>
            <p className="font-bold text-cabai">{lastEvent.title}</p>
            <p className="opacity-75 truncate">{lastEvent.note}</p>
          </>
        ) : (
          <p className="opacity-75">
            Tahan tombol atau tekan <strong>Spasi</strong>, lepas di area ★ untuk angka 6.
          </p>
        )}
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
            <div className="h-full w-[38%] bg-cabai flex items-center justify-center text-[9px] font-bold text-krem">
              LEMAH
            </div>
            <div className="h-full w-[24%] bg-madu flex items-center justify-center text-[9px] font-bold text-malam">
              BIASA
            </div>
            <div className="h-full w-[16%] bg-tosca flex items-center justify-center">
              <Star className="h-3 w-3 text-malam fill-malam" />
            </div>
            <div className="h-full flex-1 bg-neon" />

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
