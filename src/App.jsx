import { useState } from "react";
import { Volume2, VolumeX, RotateCcw } from "lucide-react";
import { GameStage } from "./components/game/GameStage";
import { PlayerQueue } from "./components/game/PlayerQueue";
import { PhaseDock } from "./components/game/PhaseDock";
import { Modal } from "./components/ui/Modal";
import { EventBadge } from "./components/game/EventBadge";
import {
  BOARD_TILES,
  DANA_UMUM_CARDS,
  GROUP_COLORS,
  INITIAL_PLAYERS,
  KESEMPATAN_CARDS,
  ORMAS_TOLL,
  PARKIR_LIAR_FINE,
  SOUND_HOREG_FINE,
  formatRupiahRb,
  rupiahToRb,
} from "./data/mockGameState";

const MAX_ROUNDS = 12;
const RENT_MULTIPLIERS = [1, 2, 3, 4.5];
const LEVEL_NAMES = ["Tanah Kosong", "Homestay", "Villa", "Resor"];

export default function App() {
  const [screen, setScreen] = useState("landing");
  const [soundOn, setSoundOn] = useState(true);
  const [modal, setModal] = useState(null);

  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [tileOwners, setTileOwners] = useState({}); // { [tileId]: { ownerId, level } }
  const [treasuryPool, setTreasuryPool] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [round, setRound] = useState(1);
  const [lastEvent, setLastEvent] = useState(null);
  const [history, setHistory] = useState([]);
  const [finished, setFinished] = useState(false);
  const [landingShake, setLandingShake] = useState(false);

  const [pendingMove, setPendingMove] = useState(null);
  const [pendingAction, setPendingAction] = useState(null); // { type: "buy" | "upgrade", tile, playerIndex, level }

  const activePlayer = players[activeIndex];

  const pushLog = (title, note, kind = null) => {
    const entry = { title, note, kind, time: `Ronde ${round}` };
    setLastEvent(entry);
    setHistory((prev) => [entry, ...prev].slice(0, 20));
  };

  const resetGame = () => {
    setPlayers(INITIAL_PLAYERS.map((p) => ({ ...p })));
    setTileOwners({});
    setTreasuryPool(0);
    setActiveIndex(0);
    setRound(1);
    setLastEvent(null);
    setHistory([]);
    setFinished(false);
    setPendingMove(null);
    setPendingAction(null);
  };

  const advanceTurn = (updatedPlayers, currentIdx) => {
    const alive = updatedPlayers.filter((p) => !p.bankrupt);
    if (alive.length <= 1) {
      setFinished(true);
      setModal("scores");
      return;
    }

    let nextIdx = (currentIdx + 1) % updatedPlayers.length;
    let wrapped = nextIdx <= currentIdx;
    while (updatedPlayers[nextIdx].bankrupt) {
      nextIdx = (nextIdx + 1) % updatedPlayers.length;
      if (nextIdx <= currentIdx) wrapped = true;
    }

    if (wrapped) {
      if (round >= MAX_ROUNDS) {
        setFinished(true);
        setModal("scores");
        return;
      }
      setRound((r) => r + 1);
    }
    setActiveIndex(nextIdx);
  };

  const applyCashDelta = (playerIndex, delta, labelTitle, labelNote, basePlayers = players, kind = null) => {
    const nextPlayers = basePlayers.map((p, i) => {
      if (i !== playerIndex) return p;
      const newCash = p.cash + delta;
      if (newCash < 0) {
        return { ...p, cash: 0, bankrupt: true };
      }
      return { ...p, cash: newCash };
    });

    // If someone went bankrupt, release their properties
    if (nextPlayers[playerIndex].bankrupt) {
      const bankruptId = nextPlayers[playerIndex].id;
      setTileOwners((prev) => {
        const copy = { ...prev };
        Object.keys(copy).forEach((tid) => {
          if (copy[tid]?.ownerId === bankruptId) delete copy[tid];
        });
        return copy;
      });
      pushLog(`${nextPlayers[playerIndex].name} Bangkrut!`, "Semua aset wisata dilelang kembali ke bank.");
    }

    pushLog(labelTitle, labelNote, kind);
    setPlayers(nextPlayers);
    return nextPlayers;
  };

  const completeOrmasAction = (action, outcome, basePlayers = players) => {
    const player = basePlayers[action.playerIndex];
    let nextPlayers = basePlayers;
    let logTitle;
    let logNote;
    let kind = "ormas";

    if (outcome === "pay") {
      const toll = rupiahToRb(ORMAS_TOLL);
      nextPlayers = basePlayers.map((p, i) =>
        i === action.playerIndex ? { ...p, cash: p.cash - toll } : p
      );
      setTreasuryPool((pool) => pool + toll);
      logTitle = `${player.name} Bayar uang keamanan`;
      logNote = `Lewat dengan ${formatRupiahRb(toll)} masuk ke Kas Daerah.`;
    } else if (outcome === "negotiate") {
      const roll = Math.floor(Math.random() * 6) + 1;
      if (roll >= 4) {
        logTitle = `${player.name} Negosiasi berhasil`;
        logNote = `Dadu ${roll}: lolos gratis, wes lancar!`;
      } else {
        nextPlayers = basePlayers.map((p, i) =>
          i === action.playerIndex ? { ...p, skipTurns: 1 } : p
        );
        logTitle = `${player.name} Kerja bakti`;
        logNote = `Dadu ${roll}: bersih-bersih pos, lalu lewat 1 giliran.`;
      }
    } else {
      nextPlayers = basePlayers.map((p, i) =>
        i === action.playerIndex ? { ...p, skipTurns: 1 } : p
      );
      logTitle = `${player.name} Kerja bakti`;
      logNote = "Uang belum cukup; beres-beres pos, lalu lewat 1 giliran.";
    }

    setPlayers(nextPlayers);
    setPendingAction(null);
    pushLog(logTitle, logNote, kind);
    if (action.remainingSteps > 0) {
      setPendingMove({
        id: Date.now(),
        playerId: player.id,
        playerIndex: action.playerIndex,
        fromPos: 18,
        dice: action.remainingSteps,
        isPerfect: false,
        startPaid: action.startPaid,
      });
    } else {
      advanceTurn(nextPlayers, action.playerIndex);
    }
  };

  const handleRollComplete = ({ dice, isPerfect }) => {
    if (pendingMove || pendingAction || finished || activePlayer.skipTurns > 0) return;
    setPendingMove({
      id: Date.now(),
      playerId: activePlayer.id,
      playerIndex: activeIndex,
      fromPos: activePlayer.position,
      dice,
      isPerfect,
    });
  };

  const handleAnimationDone = (move) => {
    setPendingMove(null);
    const pIdx = move.playerIndex;
    const current = players[pIdx];
    const rawNext = move.fromPos + move.dice;
    const passedStart = rawNext >= BOARD_TILES.length;
    const nextPos = rawNext % BOARD_TILES.length;
    const tile = BOARD_TILES[nextPos];

    let updatedPlayers = players.map((p, i) =>
      i === pIdx
        ? { ...p, position: nextPos, cash: p.cash + (passedStart ? 200 : 0) }
        : p
    );

    if (passedStart && nextPos !== 0) {
      pushLog(`${current.name} Lewat MULAI`, "Terima gaji perjalanan +Rp200rb!");
    }

    // Evaluate tile landing rules
    if (tile.type === "start") {
      setPlayers(updatedPlayers);
      pushLog(`${current.name} di MULAI`, "Dapat bonus gaji +Rp200rb!");
      advanceTurn(updatedPlayers, pIdx);
      return;
    }

    if (tile.type === "gotojail") {
      updatedPlayers = updatedPlayers.map((p, i) =>
        i === pIdx ? { ...p, position: 6, inJail: true, jailTurns: 0 } : p
      );
      setPlayers(updatedPlayers);
      pushLog(`${current.name} Kena Tilang!`, "Langsung masuk ke Pos Tilang!");
      advanceTurn(updatedPlayers, pIdx);
      return;
    }

    if (tile.type === "jail") {
      setPlayers(updatedPlayers);
      pushLog(`${current.name} Lewat Pos Tilang`, "Hanya melintas dengan aman.");
      advanceTurn(updatedPlayers, pIdx);
      return;
    }

    if (tile.type === "parking") {
      const bonus = treasuryPool;
      updatedPlayers = updatedPlayers.map((p, i) =>
        i === pIdx ? { ...p, cash: p.cash + bonus } : p
      );
      setTreasuryPool(0);
      setPlayers(updatedPlayers);
      pushLog(
        `${current.name} di Parkir Gratis`,
        bonus > 0 ? `Klaim seluruh Kas Daerah +${formatRupiahRb(bonus)}!` : "Istirahat sejenak, Kas Daerah masih kosong."
      );
      advanceTurn(updatedPlayers, pIdx);
      return;
    }

    if (tile.type === "tax") {
      setTreasuryPool((t) => t + tile.rent);
      const afterTax = updatedPlayers.map((p, i) => {
        if (i !== pIdx) return p;
        const c = p.cash - tile.rent;
        return c < 0 ? { ...p, cash: 0, bankrupt: true } : { ...p, cash: c };
      });
      setPlayers(afterTax);
      pushLog(`${current.name} Bayar Pajak Wisata`, `-${formatRupiahRb(tile.rent)} masuk ke Kas Daerah.`);
      advanceTurn(afterTax, pIdx);
      return;
    }

    if (tile.type === "chance" || tile.type === "chest") {
      const deck = tile.type === "chance" ? KESEMPATAN_CARDS : DANA_UMUM_CARDS;
      const card = deck[Math.floor(Math.random() * deck.length)];
      if (card.toPool && card.delta < 0) {
        setTreasuryPool((t) => t + Math.abs(card.delta));
      }
      const afterCard = updatedPlayers.map((p, i) => {
        if (i !== pIdx) return p;
        const c = p.cash + card.delta;
        return c < 0 ? { ...p, cash: 0, bankrupt: true } : { ...p, cash: c };
      });
      setPlayers(afterCard);
      pushLog(
        `${tile.type === "chance" ? "Kesempatan" : "Dana Umum"}: ${card.title}`,
        `${current.name} — ${card.note}`
      );
      advanceTurn(afterCard, pIdx);
      return;
    }

    // Property or Transport
    if (tile.type === "property" || tile.type === "transport") {
      const ownership = tileOwners[tile.id];

      // 1) Unowned -> offer to buy
      if (!ownership) {
        setPlayers(updatedPlayers);
        setPendingAction({ type: "buy", tile, playerIndex: pIdx });
        return;
      }

      // 2) Owned by self -> offer upgrade if property and level < 3
      if (ownership.ownerId === current.id) {
        setPlayers(updatedPlayers);
        if (tile.type === "property" && ownership.level < 3) {
          setPendingAction({
            type: "upgrade",
            tile,
            playerIndex: pIdx,
            level: ownership.level,
          });
        } else {
          pushLog(`${current.name} di ${tile.name}`, "Destinasi milik sendiri.");
          advanceTurn(updatedPlayers, pIdx);
        }
        return;
      }

      // 3) Owned by another player -> pay rent!
      const ownerIdx = updatedPlayers.findIndex((p) => p.id === ownership.ownerId);
      let rentAmount = tile.rent;
      if (tile.type === "property") {
        rentAmount = Math.round(tile.rent * RENT_MULTIPLIERS[ownership.level || 0]);
      } else {
        const transportCount = Object.entries(tileOwners).filter(
          ([tid, info]) =>
            info.ownerId === ownership.ownerId &&
            BOARD_TILES[Number(tid)]?.type === "transport"
        ).length;
        rentAmount = tile.rent * Math.max(1, transportCount);
      }

      const paidAmount = Math.min(updatedPlayers[pIdx].cash, rentAmount);
      const afterRent = updatedPlayers.map((p, i) => {
        if (i === pIdx) {
          const left = p.cash - rentAmount;
          return left < 0 ? { ...p, cash: 0, bankrupt: true } : { ...p, cash: left };
        }
        if (i === ownerIdx) {
          return { ...p, cash: p.cash + paidAmount };
        }
        return p;
      });

      setPlayers(afterRent);
      pushLog(
        `${current.name} Bayar Sewa di ${tile.name}`,
        `Bayar ${formatRupiahRb(paidAmount)} ke ${updatedPlayers[ownerIdx].name}.`
      );
      advanceTurn(afterRent, pIdx);
    }
  };

  // Property Decision Handlers
  const handleBuyDecision = (buy) => {
    if (!pendingAction) return;
    const { tile, playerIndex } = pendingAction;
    const buyer = players[playerIndex];

    if (buy && buyer.cash >= tile.price) {
      const nextPlayers = players.map((p, i) =>
        i === playerIndex ? { ...p, cash: p.cash - tile.price } : p
      );
      setPlayers(nextPlayers);
      setTileOwners((prev) => ({
        ...prev,
        [tile.id]: { ownerId: buyer.id, level: 0 },
      }));
      pushLog(
        `${buyer.name} Membeli ${tile.name}`,
        `Investasi wisata seharga ${formatRupiahRb(tile.price)}.`
      );
      setPendingAction(null);
      advanceTurn(nextPlayers, playerIndex);
    } else {
      pushLog(`${buyer.name} Melewati ${tile.name}`, "Tidak membeli destinasi.");
      setPendingAction(null);
      advanceTurn(players, playerIndex);
    }
  };

  const handleUpgradeDecision = (upgrade) => {
    if (!pendingAction) return;
    const { tile, playerIndex, level } = pendingAction;
    const owner = players[playerIndex];

    if (upgrade && owner.cash >= tile.upgradeCost && level < 3) {
      const nextLevel = level + 1;
      const nextPlayers = players.map((p, i) =>
        i === playerIndex ? { ...p, cash: p.cash - tile.upgradeCost } : p
      );
      setPlayers(nextPlayers);
      setTileOwners((prev) => ({
        ...prev,
        [tile.id]: { ownerId: owner.id, level: nextLevel },
      }));
      pushLog(
        `${owner.name} Upgrade ${tile.name}`,
        `Naik kelas ke ${LEVEL_NAMES[nextLevel]} (-${formatRupiahRb(tile.upgradeCost)})!`
      );
      setPendingAction(null);
      advanceTurn(nextPlayers, playerIndex);
    } else {
      setPendingAction(null);
      advanceTurn(players, playerIndex);
    }
  };

  // Jail Handlers
  const handlePayJailFine = () => {
    if (activePlayer.cash < 100) return;
    setTreasuryPool((t) => t + 100);
    const nextPlayers = players.map((p, i) =>
      i === activeIndex ? { ...p, cash: p.cash - 100, inJail: false, jailTurns: 0 } : p
    );
    setPlayers(nextPlayers);
    pushLog(`${activePlayer.name} Bayar Denda Tilang`, "Bebas dari Pos Tilang (-Rp100rb).");
  };

  const handleWaitJail = () => {
    const turns = activePlayer.jailTurns + 1;
    const released = turns >= 2;
    const nextPlayers = players.map((p, i) =>
      i === activeIndex
        ? { ...p, inJail: !released, jailTurns: released ? 0 : turns }
        : p
    );
    setPlayers(nextPlayers);
    pushLog(
      `${activePlayer.name} Menunggu di Pos Tilang`,
      released ? "Masa tilang selesai, giliran depan bebas jalan!" : "Masih menunggu 1 giliran lagi."
    );
    advanceTurn(nextPlayers, activeIndex);
  };

  // Calculate total net worth (cash + owned properties + upgrades)
  const getNetWorth = (player) => {
    let assetValue = 0;
    Object.entries(tileOwners).forEach(([tid, info]) => {
      if (info.ownerId === player.id) {
        const t = BOARD_TILES[Number(tid)];
        assetValue += t.price + (info.level || 0) * (t.upgradeCost || 0);
      }
    });
    return player.cash + assetValue;
  };

  const rankedPlayers = [...players].sort((a, b) => getNetWorth(b) - getNetWorth(a));

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none text-malam">
      {/* Full-bleed live 3D East Java Monopoly board */}
      <GameStage
        mode={screen}
        players={players}
        tileOwners={tileOwners}
        pendingMove={pendingMove}
        onAnimationDone={handleAnimationDone}
      />

      {screen === "landing" ? (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center p-5 md:p-10">
          <div className="pointer-events-auto flex w-full max-w-[360px] flex-col gap-3">
            <div className="rounded-2xl border-[3px] border-malam bg-krem p-6 shadow-[6px_6px_0_#1B1E2E] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border-2 border-malam bg-cabai px-3 py-0.5 text-[11px] font-bold text-krem">
                  Monopoly Jawa Timur
                </span>
                <button
                  type="button"
                  onClick={() => setSoundOn((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-malam bg-krem px-2.5 py-1 text-xs font-bold shadow-[2px_2px_0_#1B1E2E] hover:bg-madu/30"
                >
                  {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  {soundOn ? "Audio" : "Bisu"}
                </button>
              </div>

              <div>
                <h1 className="font-display text-4xl font-bold tracking-tight leading-none">
                  Jelajah Jatim
                </h1>
                <p className="mt-2 text-sm font-medium leading-relaxed opacity-80">
                  Kuasai destinasi ikonik Jawa Timur dari Suramadu hingga Bromo,
                  bangun resor, dan kelola kas wisatamu!
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex -space-x-2">
                  {INITIAL_PLAYERS.map((p) => (
                    <span
                      key={p.id}
                      className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-malam text-[10px] font-bold text-malam"
                      style={{ backgroundColor: p.color }}
                    >
                      {p.initials}
                    </span>
                  ))}
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-malam bg-malam text-[10px] font-bold text-krem">
                    +24
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75">
                  <span className="h-2 w-2 rounded-full bg-tosca" />
                  24 destinasi &amp; ikon Jatim
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setModal("online-soon")}
              className="w-full rounded-xl border-[3px] border-malam bg-madu py-3.5 text-sm font-extrabold uppercase tracking-wide shadow-[5px_5px_0_#1B1E2E] active:translate-y-0.5 active:shadow-[2px_2px_0_#1B1E2E] transition-all"
            >
              Main Online
            </button>
            <button
              type="button"
              onClick={() => {
                resetGame();
                setScreen("game");
              }}
              className="w-full rounded-xl border-[3px] border-malam bg-krem py-3.5 text-sm font-extrabold uppercase tracking-wide shadow-[5px_5px_0_#1B1E2E] active:translate-y-0.5 active:shadow-[2px_2px_0_#1B1E2E] transition-all"
            >
              Main Local
            </button>

            <div className="rounded-2xl border-[3px] border-malam bg-krem px-5 py-3.5 shadow-[5px_5px_0_#1B1E2E] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold underline underline-offset-2">
                <button type="button" onClick={() => setModal("rules")}>Cara Main</button>
                <button type="button" onClick={() => setModal("scores")}>Peringkat</button>
                <button type="button" onClick={() => setModal("community")}>Komunitas</button>
              </div>
              <p className="text-[11px] font-medium opacity-65 pt-1 border-t border-malam/15">
                Edisi Wisata Jawa Timur • Aset 3D Prosedural Orisinal
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-5">
          {/* Top Row */}
          <div className="flex items-start justify-between gap-4">
            <div className="pointer-events-auto flex flex-col gap-2.5">
              <span className="inline-flex w-fit items-center rounded-xl border-[2.5px] border-malam bg-krem px-3.5 py-1 text-xs font-extrabold shadow-[3px_3px_0_#1B1E2E]">
                Ronde {round} / {MAX_ROUNDS}
              </span>
              <PlayerQueue
                players={players}
                activeIndex={activeIndex}
                treasuryPool={treasuryPool}
              />
            </div>

            <div className="pointer-events-auto flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setModal("assets")}
                className="rounded-xl border-[2.5px] border-malam bg-krem px-3.5 py-2 text-xs font-extrabold uppercase shadow-[3px_3px_0_#1B1E2E] hover:bg-madu/40 transition-colors"
              >
                Lihat Aset
              </button>
              <button
                type="button"
                onClick={() => setModal("history")}
                className="rounded-xl border-[2.5px] border-malam bg-krem px-3.5 py-2 text-xs font-extrabold uppercase shadow-[3px_3px_0_#1B1E2E] hover:bg-madu/40 transition-colors"
              >
                Riwayat ({history.length})
              </button>
              <button
                type="button"
                onClick={resetGame}
                className="inline-flex items-center gap-1 rounded-xl border-[2.5px] border-malam bg-krem px-3 py-2 text-xs font-extrabold uppercase shadow-[3px_3px_0_#1B1E2E] hover:bg-madu/40 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Ulang
              </button>
              <button
                type="button"
                onClick={() => setScreen("landing")}
                className="rounded-xl border-[2.5px] border-malam bg-krem px-3.5 py-2 text-xs font-extrabold uppercase shadow-[3px_3px_0_#1B1E2E] hover:bg-cabai hover:text-krem transition-colors"
              >
                Menu
              </button>
            </div>
          </div>

          {/* Bottom-center: Action Dock */}
          <div className="pointer-events-auto">
            <PhaseDock
              player={activePlayer}
              disabled={finished || Boolean(pendingMove) || Boolean(pendingAction)}
              animating={Boolean(pendingMove)}
              inJailChoice={activePlayer.inJail && !finished}
              lastEvent={lastEvent}
              onRollComplete={handleRollComplete}
              onPayJailFine={handlePayJailFine}
              onWaitJail={handleWaitJail}
            />
          </div>
        </div>
      )}

      {/* Property Buy Modal */}
      {pendingAction?.type === "buy" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border-[3px] border-malam bg-krem overflow-hidden shadow-[8px_8px_0_#1B1E2E]">
            <div
              className="px-5 py-4 border-b-[3px] border-malam text-krem"
              style={{ backgroundColor: GROUP_COLORS[pendingAction.tile.group] || "#3B4263" }}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">
                {pendingAction.tile.region}
              </p>
              <h3 className="font-display text-2xl font-bold leading-tight">
                {pendingAction.tile.name}
              </h3>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="opacity-70">Harga Beli</span>
                  <span className="font-extrabold">{formatRupiahRb(pendingAction.tile.price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Tarif Sewa Dasar</span>
                  <span className="font-bold">{formatRupiahRb(pendingAction.tile.rent)}</span>
                </div>
                {pendingAction.tile.upgradeCost > 0 && (
                  <div className="flex justify-between">
                    <span className="opacity-70">Biaya Upgrade</span>
                    <span className="font-bold">{formatRupiahRb(pendingAction.tile.upgradeCost)}</span>
                  </div>
                )}
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={players[pendingAction.playerIndex].cash < pendingAction.tile.price}
                  onClick={() => handleBuyDecision(true)}
                  className="flex-1 rounded-xl border-2 border-malam bg-madu py-2.5 text-sm font-extrabold shadow-[0_3px_0_#1B1E2E] active:translate-y-0.5 disabled:opacity-45"
                >
                  Beli ({formatRupiahRb(pendingAction.tile.price)})
                </button>
                <button
                  type="button"
                  onClick={() => handleBuyDecision(false)}
                  className="rounded-xl border-2 border-malam bg-white px-4 py-2.5 text-sm font-bold shadow-[0_3px_0_#1B1E2E] active:translate-y-0.5"
                >
                  Lewati
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Property Upgrade Modal */}
      {pendingAction?.type === "upgrade" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border-[3px] border-malam bg-krem overflow-hidden shadow-[8px_8px_0_#1B1E2E]">
            <div
              className="px-5 py-4 border-b-[3px] border-malam text-krem"
              style={{ backgroundColor: GROUP_COLORS[pendingAction.tile.group] || "#3B4263" }}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">
                Milik Sendiri • {LEVEL_NAMES[pendingAction.level]}
              </p>
              <h3 className="font-display text-2xl font-bold leading-tight">
                Upgrade {pendingAction.tile.name}
              </h3>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm opacity-80">
                Bangun <strong>{LEVEL_NAMES[pendingAction.level + 1]}</strong> untuk
                menaikkan tarif sewa menjadi{" "}
                <strong>
                  {formatRupiahRb(
                    Math.round(pendingAction.tile.rent * RENT_MULTIPLIERS[pendingAction.level + 1])
                  )}
                </strong>
                .
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={players[pendingAction.playerIndex].cash < pendingAction.tile.upgradeCost}
                  onClick={() => handleUpgradeDecision(true)}
                  className="flex-1 rounded-xl border-2 border-malam bg-tosca py-2.5 text-sm font-extrabold shadow-[0_3px_0_#1B1E2E] active:translate-y-0.5 disabled:opacity-45"
                >
                  Bangun ({formatRupiahRb(pendingAction.tile.upgradeCost)})
                </button>
                <button
                  type="button"
                  onClick={() => handleUpgradeDecision(false)}
                  className="rounded-xl border-2 border-malam bg-white px-4 py-2.5 text-sm font-bold shadow-[0_3px_0_#1B1E2E] active:translate-y-0.5"
                >
                  Nanti
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modal === "assets" && (
        <Modal title="Daftar Aset Wisata" onClose={() => setModal(null)}>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {players.map((p) => {
              const owned = Object.entries(tileOwners).filter(([, info]) => info.ownerId === p.id);
              return (
                <div key={p.id} className="rounded-xl border border-krem/15 bg-malam/60 p-3 space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span style={{ color: p.color }}>{p.name}</span>
                    <span className="text-krem/80">Total Kekayaan: {formatRupiahRb(getNetWorth(p))}</span>
                  </div>
                  {owned.length === 0 ? (
                    <p className="text-xs text-krem/50">Belum memiliki destinasi.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {owned.map(([tid, info]) => {
                        const tile = BOARD_TILES[Number(tid)];
                        return (
                          <span
                            key={tid}
                            className="rounded-lg bg-krem/10 px-2 py-1 text-[11px] text-krem"
                          >
                            {tile.name} ({LEVEL_NAMES[info.level || 0]})
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Modal>
      )}

      {modal === "rules" && (
        <Modal title="Cara Main Jelajah Jatim" onClose={() => setModal(null)}>
          <ol className="list-decimal list-inside space-y-2">
            <li>Setiap pemain mulai dari <strong>MULAI (Surabaya)</strong> dengan modal Rp1,5 jt.</li>
            <li>Melewati atau singgah di <strong>MULAI</strong> mendapat gaji +Rp200rb.</li>
            <li>Singgah di destinasi kosong untuk membelinya, atau upgrade hingga <strong>Resor</strong> saat mampir kembali.</li>
            <li>Pemilik total kekayaan tertinggi (Kas + Aset) setelah {MAX_ROUNDS} ronde menang!</li>
          </ol>
        </Modal>
      )}

      {modal === "scores" && (
        <Modal
          title={finished ? "Pemenang Jelajah Jatim!" : "Peringkat Kekayaan"}
          onClose={() => setModal(null)}
        >
          <div className="space-y-2">
            {rankedPlayers.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-krem/10 bg-malam/60 px-3 py-2.5"
              >
                <span className="font-semibold text-krem">
                  #{idx + 1} {p.name} {p.bankrupt ? "(Bangkrut)" : ""}
                </span>
                <span className="text-tosca font-semibold">
                  {formatRupiahRb(getNetWorth(p))}
                </span>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {modal === "history" && (
        <Modal title="Riwayat Perjalanan" onClose={() => setModal(null)}>
          {history.length === 0 ? (
            <p className="text-krem/55">Belum ada aksi. Kocok dadu untuk memulai!</p>
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {history.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-krem/10 bg-malam/60 p-2.5 text-xs"
                >
                  <p className="font-semibold text-neon">
                    {item.time} — {item.title}
                  </p>
                  <p className="text-krem/70 mt-0.5">{item.note}</p>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}

      {modal === "community" && (
        <Modal title="Komunitas Jelajah Jatim" onClose={() => setModal(null)}>
          <p>
            Arahkan ke kanal Discord atau grup komunitas Anda sendiri untuk
            berbagi strategi dan jadwal mabar Monopoly Jawa Timur.
          </p>
        </Modal>
      )}

      {modal === "online-soon" && (
        <Modal title="Mode Online" onClose={() => setModal(null)}>
          <p>
            Siapkan backend realtime (mis. WebSocket / PartyKit) untuk ruang
            bermain online. Untuk saat ini silakan langsung coba <strong>Main Local</strong>.
          </p>
        </Modal>
      )}
    </div>
  );
}
