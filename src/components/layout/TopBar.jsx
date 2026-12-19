import { Volume2, VolumeX, BookOpen, Trophy, Users } from "lucide-react";
import { Button } from "../ui/Button";

export function TopBar({ onOpenModal, soundOn, onToggleSound, inGame, onBackHome }) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 md:px-6 py-3.5 border-b border-krem/10 bg-malam/85 backdrop-blur-md">
      <button
        onClick={onBackHome}
        className="flex items-center gap-2.5 text-left group"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neon/15 border border-neon/40">
          <span className="h-2.5 w-2.5 rounded-full bg-neon animate-pulse" />
        </span>
        <div>
          <span className="font-display text-base md:text-lg font-bold tracking-tight text-krem group-hover:text-neon transition-colors">
            Kedai Malam
          </span>
          {inGame && (
            <span className="hidden sm:inline-block ml-2 rounded-md bg-tosca/15 px-2 py-0.5 text-[11px] font-medium text-tosca">
              Mode Meja
            </span>
          )}
        </div>
      </button>

      <nav className="hidden md:flex items-center gap-1">
        <Button variant="ghost" className="py-2 px-3" onClick={() => onOpenModal("rules")}>
          <BookOpen className="h-4 w-4" />
          Cara Main
        </Button>
        <Button variant="ghost" className="py-2 px-3" onClick={() => onOpenModal("scores")}>
          <Trophy className="h-4 w-4" />
          Papan Skor
        </Button>
        <Button variant="ghost" className="py-2 px-3" onClick={() => onOpenModal("community")}>
          <Users className="h-4 w-4" />
          Komunitas
        </Button>
      </nav>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          className="py-2 px-3 text-xs md:text-sm"
          onClick={onToggleSound}
          aria-label={soundOn ? "Matikan audio" : "Nyalakan audio"}
        >
          {soundOn ? <Volume2 className="h-4 w-4 text-tosca" /> : <VolumeX className="h-4 w-4 text-krem/50" />}
          <span className="hidden sm:inline">{soundOn ? "Audio Hidup" : "Audio Mati"}</span>
        </Button>
      </div>
    </header>
  );
}
