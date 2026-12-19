import { Users, Play, Sparkles } from "lucide-react";
import { Button } from "../ui/Button";

export function HeroPanel({ activeTables, onStartLocal, onStartOnline }) {
  return (
    <section className="flex flex-col justify-center gap-6 px-6 py-10 md:px-12 lg:px-16">
      <div className="space-y-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-tosca/30 bg-tosca/10 px-3.5 py-1 text-xs font-semibold text-tosca">
          <span className="h-2 w-2 rounded-full bg-tosca animate-pulse" />
          {activeTables} meja sedang ramai (simulasi)
        </span>

        <h1 className="font-display text-4xl md:text-5xl font-bold leading-[1.1] tracking-tight text-krem">
          Racik strategi, layani drama{" "}
          <span className="text-neon">jam 2 pagi.</span>
        </h1>

        <p className="text-sm md:text-base text-krem/70 max-w-md leading-relaxed">
          Permainan papan kasual bertema kuliner malam. Kelola modal, jaga
          reputasi lapak, dan hadapi kejadian tak terduga bareng teman dalam satu
          layar atau online.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex -space-x-2.5">
          {["KM", "RK", "ST", "DN"].map((label, idx) => (
            <div
              key={label}
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-malam text-[10px] font-bold text-malam"
              style={{
                backgroundColor: ["#FF8A3D", "#2EC4B6", "#F4C95D", "#F7F1E3"][idx],
              }}
            >
              {label}
            </div>
          ))}
        </div>
        <span className="text-xs text-krem/60">
          Tanpa instalasi berat • Bisa dipasang sebagai PWA
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 max-w-md">
        <Button onClick={onStartLocal} className="flex-1 py-3.5">
          <Play className="h-4 w-4 fill-current" />
          Mode Meja (Lokal)
        </Button>
        <Button variant="secondary" onClick={onStartOnline} className="flex-1 py-3.5">
          <Users className="h-4 w-4" />
          Main Bareng (Online)
        </Button>
      </div>

      <div className="pt-4 border-t border-krem/10 max-w-md flex items-center gap-2 text-xs text-krem/50">
        <Sparkles className="h-3.5 w-3.5 text-madu shrink-0" />
        <span>
          Slot mitra lokal (diegetik &amp; footer) tersedia di arena permainan.
        </span>
      </div>
    </section>
  );
}
