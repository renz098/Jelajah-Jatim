import { formatRupiahRb } from "../../data/mockGameState";

export function PlayerQueue({ players, activeIndex, treasuryPool }) {
  return (
    <div className="flex flex-col gap-2 w-48 md:w-56">
      {/* Kas Daerah card */}
      <div className="rounded-xl border-[2.5px] border-malam bg-krem px-3 py-2 shadow-[3px_3px_0_#1B1E2E]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-malam bg-cabai text-[11px] font-extrabold text-krem">
            Rp
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold leading-tight">Kas Daerah</p>
            <p className="text-xs font-extrabold text-cabai">
              {formatRupiahRb(treasuryPool)}
            </p>
          </div>
        </div>
      </div>

      {/* Player cards */}
      {players.map((player, idx) => {
        const isActive = idx === activeIndex && !player.bankrupt;
        return (
          <div
            key={player.id}
            className={`rounded-xl border-[2.5px] border-malam px-3 py-2 shadow-[3px_3px_0_#1B1E2E] transition-all ${
              player.bankrupt
                ? "bg-slate-300 text-malam/50 opacity-60"
                : isActive
                ? "bg-madu text-malam"
                : "bg-krem text-malam"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-malam text-[11px] font-bold text-malam"
                style={{ backgroundColor: player.color }}
              >
                {player.initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold leading-tight">
                  {player.name}
                  {player.inJail && !player.bankrupt && (
                    <span className="ml-1 text-[10px] font-extrabold text-cabai">
                      (Tilang)
                    </span>
                  )}
                  {player.bankrupt && (
                    <span className="ml-1 text-[10px] font-extrabold text-cabai">
                      (Bangkrut)
                    </span>
                  )}
                </p>
                <p className="text-xs font-semibold opacity-85">
                  {formatRupiahRb(player.cash)}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
