import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, RotateCcw, Gift, CloudRain, Landmark, CircleHelp } from "lucide-react";
import { GameStage } from "./components/game/GameStage";
import { PlayerQueue } from "./components/game/PlayerQueue";
import { PhaseDock } from "./components/game/PhaseDock";
import { TransactionModal } from "./components/game/TransactionModal";
import { Modal } from "./components/ui/Modal";
import { EventBadge } from "./components/game/EventBadge";
import { PlayerSetupModal } from "./components/landing/PlayerSetupModal";
import { assetValue as assetValueOf, mortgageValue, redemptionCost, setMortgage, swapProperties, takeover, takeoverPrice, transfer } from "./game/economy";
import destinationPhotos from "./data/destinationPhotos.json";
import { playSfx, setMuted } from "./audio/soundManager";
import {
  BOARD_TILES,
  DANA_UMUM_CARDS,
  GROUP_COLORS,
  INITIAL_PLAYERS,
  KESEMPATAN_CARDS,
  MUSIBAH_CARDS,
  ORMAS_TOLL,
  PARKIR_LIAR_FINE,
  SOUND_HOREG_FINE,
  formatRupiahRb,
  getInitials,
  rupiahToRb,
} from "./data/mockGameState";

const MAX_ROUNDS = 12;
const LATEST_RESULTS_KEY = "jelajah-jatim-hasil-terakhir";

// Results of the most recently finished game, kept in localStorage for the "Peringkat" menu.
function loadLatestResults() {
  try {
    return JSON.parse(localStorage.getItem(LATEST_RESULTS_KEY)) || null;
  } catch {
    return null;
  }
}
const RENT_MULTIPLIERS = [1, 2, 3, 4.5];
const LEVEL_NAMES = ["Tanah Kosong", "Homestay", "Villa", "Resor"];

export default function App() {
  const [screen, setScreen] = useState("landing");
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem("jelajah-jatim-audio") !== "off");
  const [modal, setModal] = useState(null);
  const [drawnCard, setDrawnCard] = useState(null);
  const [transaction, setTransaction] = useState(null);
  const [transactionError, setTransactionError] = useState("");

  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [tileOwners, setTileOwners] = useState({}); // { [tileId]: { ownerId, level } }
  const [treasuryPool, setTreasuryPool] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [round, setRound] = useState(1);
  const [history, setHistory] = useState([]);
  const [finished, setFinished] = useState(false);
  const [latestResults, setLatestResults] = useState(loadLatestResults);

  const [pendingMove, setPendingMove] = useState(null);
  const [pendingAction, setPendingAction] = useState(null); // { type: "buy" | "upgrade", tile, playerIndex, level }

  const activePlayer = players[activeIndex];

  const pushLog = (title, note, kind = null) => {
    const entry = { title, note, kind, time: `Ronde ${round}` };
    setHistory((prev) => [entry, ...prev].slice(0, 20));
  };

  // Start a fresh game. Without names (the "Ulang" button) the current names are kept.
  const resetGame = (names = players.map((p) => p.name)) => {
    setDrawnCard(null);
    setTransaction(null);
    setModal(null);
    setPlayers(INITIAL_PLAYERS.map((p, i) => ({ ...p, name: names[i], initials: getInitials(names[i]) })));
    setTileOwners({});
    setTreasuryPool(0);
    setActiveIndex(0);
    setRound(1);
    setHistory([]);
    setFinished(false);
    setPendingMove(null);
    setPendingAction(null);
  };

  const advanceTurn = (updatedPlayers, currentIdx) => {
    const bankruptIds = new Set(updatedPlayers.filter((p) => p.bankrupt).map((p) => p.id));
    if (bankruptIds.size) {
      setTileOwners((previous) => Object.fromEntries(Object.entries(previous).filter(([, info]) => !bankruptIds.has(info.ownerId))));
    }
    let nextPlayers = updatedPlayers;
    const alive = nextPlayers.filter((p) => !p.bankrupt);
    if (alive.length <= 1) {
      setFinished(true); // the results are saved and shown by the "finished" effect
      return;
    }

    let nextIdx = (currentIdx + 1) % nextPlayers.length;
    let wrapped = nextIdx <= currentIdx;
    while (nextPlayers[nextIdx].bankrupt) {
      const previousIdx = nextIdx;
      nextIdx = (nextIdx + 1) % nextPlayers.length;
      if (nextIdx <= previousIdx) wrapped = true;
    }

    // A failed encounter costs the player's next turn, then clears the penalty.
    while (nextPlayers[nextIdx].skipTurns > 0) {
      const skippedPlayer = nextPlayers[nextIdx];
      nextPlayers = nextPlayers.map((p, i) =>
        i === nextIdx ? { ...p, skipTurns: p.skipTurns - 1 } : p
      );
      pushLog(`${skippedPlayer.name} Melewatkan giliran`, "Masih menjalani hukuman dari kejadian sebelumnya.");

      const previousIdx = nextIdx;
      nextIdx = (nextIdx + 1) % nextPlayers.length;
      if (nextIdx <= previousIdx) wrapped = true;
      while (nextPlayers[nextIdx].bankrupt) {
        const bankruptIdx = nextIdx;
        nextIdx = (nextIdx + 1) % nextPlayers.length;
        if (nextIdx <= bankruptIdx) wrapped = true;
      }
    }

    if (nextPlayers !== updatedPlayers) setPlayers(nextPlayers);

    if (wrapped) {
      if (round >= MAX_ROUNDS) {
        setFinished(true);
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

  const handleEncounterDecision = (choice) => {
    if (pendingAction?.type !== "encounter") return;
    const { tile, playerIndex } = pendingAction;
    const player = players[playerIndex];
    const isSoundHoreg = tile.trapKind === "soundHoreg";
    const toll = rupiahToRb(isSoundHoreg ? SOUND_HOREG_FINE : ORMAS_TOLL);

    if (choice === "pay") {
      if (player.cash < toll) return;
      const nextPlayers = players.map((p, i) =>
        i === playerIndex ? { ...p, cash: p.cash - toll } : p
      );
      setTreasuryPool((pool) => pool + toll);
      setPlayers(nextPlayers);
      playSfx("pay");
      pushLog(
        `${player.name} Membayar di ${tile.name}`,
        `${formatRupiahRb(toll)} masuk ke Kas Daerah.`,
        tile.trapKind
      );
      setPendingAction(null);
      advanceTurn(nextPlayers, playerIndex);
      return;
    }

    const roll = Math.floor(Math.random() * 6) + 1;
    const passed = roll >= 4;
    playSfx(passed ? "success" : "fail");
    const nextPlayers = players.map((p, i) =>
      i === playerIndex && !passed ? { ...p, skipTurns: p.skipTurns + 1 } : p
    );
    setPlayers(nextPlayers);
    pushLog(
      passed ? `${player.name} Lolos dari ${tile.name}` : `${player.name} Tertahan di ${tile.name}`,
      passed
        ? `Hasil dadu ${roll}: negosiasi berhasil, lanjut tanpa membayar.`
        : `Hasil dadu ${roll}: gagal negosiasi dan melewatkan giliran berikutnya.`,
      tile.trapKind
    );
    setPendingAction(null);
    advanceTurn(nextPlayers, playerIndex);
  };

  const handleRollComplete = ({ dice, isPerfect }) => {
    if (pendingMove || pendingAction || drawnCard || modal || transaction || finished || activePlayer.skipTurns > 0) return;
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
      // Landing exactly on MULAI pays out the whole Kas Daerah (taxes, fines, card payments).
      // The +Rp200rb salary was already added above because the move passed the start.
      const jackpot = treasuryPool;
      updatedPlayers = updatedPlayers.map((p, i) =>
        i === pIdx ? { ...p, cash: p.cash + jackpot } : p
      );
      if (jackpot > 0) {
        setTreasuryPool(0);
        playSfx("success");
      }
      setPlayers(updatedPlayers);
      pushLog(
        `${current.name} Singgah di MULAI`,
        jackpot > 0
          ? `Gaji +Rp200rb dan klaim seluruh Kas Daerah +${formatRupiahRb(jackpot)}!`
          : "Gaji +Rp200rb. Kas Daerah masih kosong."
      );
      advanceTurn(updatedPlayers, pIdx);
      return;
    }

    if (tile.type === "tax") {
      setTreasuryPool((t) => t + Math.min(updatedPlayers[pIdx].cash, tile.rent));
      const afterTax = updatedPlayers.map((p, i) => {
        if (i !== pIdx) return p;
        const c = p.cash - tile.rent;
        return c < 0 ? { ...p, cash: 0, bankrupt: true } : { ...p, cash: c };
      });
      setPlayers(afterTax);
      playSfx("pay");
      pushLog(`${current.name} Bayar Pajak Wisata`, `-${formatRupiahRb(tile.rent)} masuk ke Kas Daerah.`);
      advanceTurn(afterTax, pIdx);
      return;
    }

    if (tile.type === "chance" || tile.type === "chest" || tile.type === "misfortune") {
      const deck = tile.type === "chance" ? KESEMPATAN_CARDS : tile.type === "misfortune" ? MUSIBAH_CARDS : DANA_UMUM_CARDS;
      const card = deck[Math.floor(Math.random() * deck.length)];
      playSfx("card");
      setDrawnCard({ ...card, kind: tile.type === "chance" ? "Kesempatan" : tile.type === "misfortune" ? "Musibah" : "Dana Umum", player: current.name });
      if (card.toPool && card.delta < 0) {
        setTreasuryPool((t) => t + Math.min(updatedPlayers[pIdx].cash, Math.abs(card.delta)));
      }
      const afterCard = updatedPlayers.map((p, i) => {
        if (i !== pIdx) return p;
        const c = p.cash + card.delta;
        return c < 0 ? { ...p, cash: 0, bankrupt: true } : { ...p, cash: c };
      });
      setPlayers(afterCard);
      pushLog(
        `${tile.type === "chance" ? "Kesempatan" : tile.type === "misfortune" ? "Musibah" : "Dana Umum"}: ${card.title}`,
        `${current.name} — ${card.note}`
      );
      advanceTurn(afterCard, pIdx);
      return;
    }

    if (tile.type === "trap") {
      if (tile.trapKind === "parkingLiar") {
        const fine = rupiahToRb(PARKIR_LIAR_FINE);
        playSfx("pay");
        setTreasuryPool((pool) => pool + Math.min(updatedPlayers[pIdx].cash, fine));
        const afterFine = applyCashDelta(
          pIdx,
          -fine,
          `${current.name} Bayar Parkir Liar`,
          `Membayar denda ${formatRupiahRb(fine)} ke Kas Daerah.`,
          updatedPlayers,
          "parkingLiar"
        );
        advanceTurn(afterFine, pIdx);
      } else {
        setPlayers(updatedPlayers);
        setPendingAction({ type: "encounter", tile, playerIndex: pIdx });
      }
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

      if (ownership.mortgaged) {
        setPlayers(updatedPlayers);
        pushLog(`${current.name} di ${tile.name}`, "Aset sedang digadai; sewa dan upgrade tidak berlaku.");
        advanceTurn(updatedPlayers, pIdx);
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
            !info.mortgaged &&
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
      playSfx("pay");
      pushLog(
        `${current.name} Bayar Sewa di ${tile.name}`,
        `Bayar ${formatRupiahRb(paidAmount)} ke ${updatedPlayers[ownerIdx].name}.`
      );
      if (afterRent[pIdx].bankrupt || afterRent[ownerIdx]?.bankrupt) {
        advanceTurn(afterRent, pIdx);
      } else {
        setPendingAction({ type: "takeover", tile, playerIndex: pIdx });
      }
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
      playSfx("buy");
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
      playSfx("buy");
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

  const handleTakeoverDecision = (buy) => {
    if (pendingAction?.type !== "takeover") return;
    const { tile, playerIndex } = pendingAction;
    const buyer = players[playerIndex];
    if (buy) {
      const ownerName = players.find((p) => p.id === tileOwners[tile.id]?.ownerId)?.name;
      const result = takeover(players, tileOwners, tile, buyer.id);
      if (!result) return;
      setPlayers(result.players);
      setTileOwners(result.owners);
      playSfx("buy");
      pushLog(`${buyer.name} Mengambil Alih ${tile.name}`, `${formatRupiahRb(result.cost)} dibayar kepada ${ownerName}; bangunan ikut berpindah.`);
      setPendingAction(null);
      advanceTurn(result.players, playerIndex);
    } else {
      setPendingAction(null);
      advanceTurn(players, playerIndex);
    }
  };

  const openTransaction = (type) => {
    if (finished || pendingMove || pendingAction || drawnCard || modal || transaction) return;
    setTransactionError("");
    setTransaction(type);
  };

  const submitTransaction = ({ other, amount, direction, myTile, theirTile }) => {
    if (!transaction || finished || pendingMove || pendingAction || drawnCard || activePlayer.bankrupt) return;
    let result;
    let message = "";
    if (transaction === "transfer") {
      const from = direction === "request" ? other : activePlayer.id;
      const to = direction === "request" ? activePlayer.id : other;
      const nextPlayers = transfer(players, from, to, amount);
      if (nextPlayers) {
        result = { players: nextPlayers, owners: tileOwners };
        message = `${players.find((p) => p.id === from).name} mengirim ${formatRupiahRb(amount)} kepada ${players.find((p) => p.id === to).name}.`;
      }
    } else if (transaction === "swap") {
      const otherPlayer = players.find((p) => p.id === other && !p.bankrupt);
      const nextOwners = otherPlayer && myTile !== "" && theirTile !== "" && swapProperties(tileOwners, myTile, theirTile, activePlayer.id, other);
      if (nextOwners) {
        result = { players, owners: nextOwners };
        message = `${activePlayer.name} dan ${otherPlayer.name} menukar ${BOARD_TILES[Number(myTile)].name} dan ${BOARD_TILES[Number(theirTile)].name}.`;
      }
    } else if ((transaction === "mortgage" || transaction === "redeem") && myTile !== "") {
      const tile = BOARD_TILES[Number(myTile)];
      if (tile) result = setMortgage(players, tileOwners, tile, activePlayer.id, transaction === "redeem");
      if (result) message = transaction === "redeem" ? `${activePlayer.name} menebus ${tile.name} seharga ${formatRupiahRb(redemptionCost(tile))}.` : `${activePlayer.name} menggadaikan ${tile.name} dan menerima ${formatRupiahRb(mortgageValue(tile))}.`;
    }
    if (!result) {
      setTransactionError("Transaksi tidak dapat dilakukan. Periksa pemain, aset, dan saldo.");
      playSfx("fail");
      return;
    }
    setPlayers(result.players);
    setTileOwners(result.owners);
    // Swap moves assets, redeeming costs money, sending/receiving/mortgaging moves cash in.
    playSfx(transaction === "swap" ? "buy" : transaction === "redeem" ? "pay" : "gain");
    pushLog("Transaksi Berhasil", message);
    setTransaction(null);
    setTransactionError("");
  };

  // Calculate total net worth (cash + owned properties + upgrades)
  const getNetWorth = (player) => {
    let assetValue = 0;
    Object.entries(tileOwners).forEach(([tid, info]) => {
      if (info.ownerId === player.id) {
        const t = BOARD_TILES[Number(tid)];
        assetValue += assetValueOf(t, info) - (info.mortgaged ? mortgageValue(t) : 0);
      }
    });
    return player.cash + assetValue;
  };

  // Keyboard shortcuts (ignored while typing in a form field):
  // H opens/closes the help guide, M mutes/unmutes all audio.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.repeat || ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.code === "KeyH") setModal((current) => (current === "rules" ? null : current ?? "rules"));
      if (e.code === "KeyM") setSoundOn((on) => !on);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Apply the audio toggle and remember it for the next visit.
  useEffect(() => {
    setMuted(!soundOn);
    localStorage.setItem("jelajah-jatim-audio", soundOn ? "on" : "off");
  }, [soundOn]);

  // Sad sound when a player goes bankrupt, happy sound when the game ends.
  const bankruptCount = players.filter((p) => p.bankrupt).length;
  const prevBankruptCount = useRef(0);
  useEffect(() => {
    if (bankruptCount > prevBankruptCount.current) playSfx("fail");
    prevBankruptCount.current = bankruptCount;
  }, [bankruptCount]);

  // When a game ends: save its final ranking as the "latest results" and show it.
  // This runs after the render that set `finished`, so players and tileOwners are final.
  useEffect(() => {
    if (!finished) return;
    playSfx("success");
    const results = {
      finishedAt: new Date().toISOString(),
      rounds: round,
      players: players
        .map((p) => ({ id: p.id, name: p.name, color: p.color, netWorth: getNetWorth(p), bankrupt: p.bankrupt }))
        .sort((a, b) => b.netWorth - a.netWorth),
    };
    setLatestResults(results);
    localStorage.setItem(LATEST_RESULTS_KEY, JSON.stringify(results));
    setModal("scores");
  }, [finished]);

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none text-malam">
      {/* Full-bleed live 3D East Java Monopoly board */}
      <GameStage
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
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75">
                  <span className="h-2 w-2 rounded-full bg-tosca" />
                  48 petak mengelilingi Jatim
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setModal("setup")}
              className="w-full rounded-xl border-[3px] border-malam bg-krem py-3.5 text-sm font-extrabold uppercase tracking-wide shadow-[5px_5px_0_#1B1E2E] active:translate-y-0.5 active:shadow-[2px_2px_0_#1B1E2E] transition-all"
            >
              Main Lokal
            </button>

            <div className="rounded-2xl border-[3px] border-malam bg-krem px-5 py-3.5 shadow-[5px_5px_0_#1B1E2E] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold underline underline-offset-2">
                <button type="button" onClick={() => setModal("rules")}>Cara Main</button>
                <button type="button" onClick={() => setModal("scores")}>Peringkat</button>
              </div>
              <p className="text-[11px] font-medium opacity-65 pt-1 border-t border-malam/15">
                Papan 3D dengan gambar destinasi di petak. {" "}
                <a className="underline" href={`${import.meta.env.BASE_URL}images/destinasi/KREDIT.md`} target="_blank" rel="noreferrer">Kredit foto</a>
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
                onClick={() => setModal("rules")}
                title="Petunjuk permainan (tombol H)"
                className="inline-flex items-center gap-1 rounded-xl border-[2.5px] border-malam bg-madu px-3 py-2 text-xs font-extrabold uppercase shadow-[3px_3px_0_#1B1E2E] hover:bg-madu/70 transition-colors"
              >
                <CircleHelp className="h-3.5 w-3.5" />
                Bantuan
              </button>
              <button
                type="button"
                onClick={() => setSoundOn((on) => !on)}
                title={soundOn ? "Matikan audio (tombol M)" : "Nyalakan audio (tombol M)"}
                aria-label={soundOn ? "Matikan audio" : "Nyalakan audio"}
                className="inline-flex items-center rounded-xl border-[2.5px] border-malam bg-krem px-2.5 py-2 shadow-[3px_3px_0_#1B1E2E] hover:bg-madu/40 transition-colors"
              >
                {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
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
                onClick={() => resetGame()}
                className="inline-flex items-center gap-1 rounded-xl border-[2.5px] border-malam bg-krem px-3 py-2 text-xs font-extrabold uppercase shadow-[3px_3px_0_#1B1E2E] hover:bg-madu/40 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Ulang
              </button>
              <button
                type="button"
                onClick={() => (finished ? setScreen("landing") : setModal("quit"))}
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
              disabled={finished || Boolean(pendingMove) || Boolean(pendingAction) || Boolean(drawnCard) || Boolean(transaction) || Boolean(modal)}
              animating={Boolean(pendingMove)}
              onRollComplete={handleRollComplete}
              onOpenTransaction={openTransaction}
            />
          </div>
        </div>
      )}

      {transaction && (
        <TransactionModal key={transaction} type={transaction} activePlayer={activePlayer} players={players} owners={tileOwners} error={transactionError} onClose={() => { setTransaction(null); setTransactionError(""); }} onSubmit={submitTransaction} />
      )}

      {pendingAction?.type === "takeover" && (() => {
        const tile = pendingAction.tile;
        const ownership = tileOwners[tile.id];
        if (!ownership) return null;
        const buyer = players[pendingAction.playerIndex];
        const seller = players.find((p) => p.id === ownership.ownerId);
        const price = takeoverPrice(tile, ownership);
        const photo = destinationPhotos[tile.name];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm overflow-hidden rounded-2xl border-[3px] border-malam bg-krem shadow-[8px_8px_0_#1B1E2E]">
              <div className="border-b-[3px] border-malam bg-tosca px-5 py-4">
                <p className="text-xs font-bold uppercase">Sewa sudah dibayar • {tile.region}</p>
                <h3 className="font-display text-2xl font-bold">Ambil alih {tile.name}?</h3>
              </div>
              {photo && <img src={`${import.meta.env.BASE_URL}images/destinasi/${photo.file}`} alt={tile.name} className="h-36 w-full object-cover" />}
              <div className="space-y-3 p-5 text-sm">
                <p>Milik <strong>{seller?.name}</strong> • {LEVEL_NAMES[ownership.level || 0]}</p>
                <p>Bayar <strong>{formatRupiahRb(price)}</strong> kepada pemilik: dua kali nilai aset dan bangunannya. Bangunan ikut berpindah.</p>
                <p>Kas {buyer.name}: {formatRupiahRb(buyer.cash)}</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleTakeoverDecision(false)} className="flex-1 rounded-xl border-2 border-malam bg-white px-3 py-2 font-bold">Tidak Usah</button>
                  <button type="button" disabled={buyer.cash < price} onClick={() => handleTakeoverDecision(true)} className="flex-1 rounded-xl border-2 border-malam bg-madu px-3 py-2 font-bold disabled:opacity-40">Ambil Alih</button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Property Buy Modal */}
      {drawnCard && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true" aria-label={`Kartu ${drawnCard.kind}`}>
          <div className={`w-full max-w-xs rounded-3xl border-[3px] border-malam p-3 shadow-[8px_8px_0_#1B1E2E] ${drawnCard.kind === "Musibah" ? "bg-cabai" : "bg-tosca"}`}>
            <p className="mb-2 rounded-xl border-2 border-malam bg-krem px-3 py-2 text-center text-xs font-bold">{drawnCard.player} mengambil kartu {drawnCard.kind}</p>
            <div className="rounded-xl border-2 border-malam bg-krem p-4 text-center">
              <h3 className="font-display text-xl font-extrabold">{drawnCard.title}</h3>
              <div className="my-3 flex h-32 items-center justify-center rounded-xl border-2 border-malam bg-madu/30">
                {drawnCard.kind === "Musibah" ? <CloudRain className="h-20 w-20 text-cabai" strokeWidth={1.5} /> : drawnCard.kind === "Kesempatan" ? <Gift className="h-20 w-20 text-tosca" strokeWidth={1.5} /> : <Landmark className="h-20 w-20 text-tosca" strokeWidth={1.5} />}
              </div>
              <p className="mb-4 text-sm font-semibold">{drawnCard.note}</p>
              <button type="button" data-sfx="none" onClick={() => { playSfx(drawnCard.delta >= 0 ? "gain" : "pay"); setDrawnCard(null); }} className="w-full rounded-lg border-2 border-malam bg-madu px-4 py-2 font-extrabold text-malam">Lanjutkan</button>
            </div>
          </div>
        </div>
      )}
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

      {pendingAction?.type === "encounter" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl border-[3px] border-malam bg-krem shadow-[8px_8px_0_#1B1E2E]">
            <div className="border-b-[3px] border-malam bg-cabai px-5 py-4 text-krem">
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">
                {pendingAction.tile.region}
              </p>
              <h3 className="font-display text-2xl font-bold leading-tight">
                {pendingAction.tile.name}
              </h3>
            </div>
            <div className="space-y-4 p-5">
              <p className="text-sm opacity-80">
                Pilih bayar agar langsung lolos, atau negosiasi dengan dadu. Hasil 4–6 berhasil;
                hasil 1–3 membuatmu melewatkan giliran berikutnya.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={players[pendingAction.playerIndex].cash < rupiahToRb(
                    pendingAction.tile.trapKind === "soundHoreg" ? SOUND_HOREG_FINE : ORMAS_TOLL
                  )}
                  onClick={() => handleEncounterDecision("pay")}
                  className="flex-1 rounded-xl border-2 border-malam bg-madu py-2.5 text-sm font-extrabold shadow-[0_3px_0_#1B1E2E] active:translate-y-0.5 disabled:opacity-45"
                >
                  Bayar ({formatRupiahRb(rupiahToRb(
                    pendingAction.tile.trapKind === "soundHoreg" ? SOUND_HOREG_FINE : ORMAS_TOLL
                  ))})
                </button>
                <button
                  type="button"
                  onClick={() => handleEncounterDecision("negotiate")}
                  className="flex-1 rounded-xl border-2 border-malam bg-tosca py-2.5 text-sm font-extrabold shadow-[0_3px_0_#1B1E2E] active:translate-y-0.5"
                >
                  Negosiasi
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
                            {tile.name} ({LEVEL_NAMES[info.level || 0]}{info.mortgaged ? ", digadai" : ""})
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
          <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
            <section>
              <h3 className="mb-1 font-bold text-madu">Tujuan</h3>
              <p>
                {INITIAL_PLAYERS.length} pemain bergantian di satu layar, masing-masing mulai dari <strong>MULAI (Surabaya)</strong> dengan
                modal {formatRupiahRb(INITIAL_PLAYERS[0].cash)}. Setelah {MAX_ROUNDS} ronde, pemain dengan total kekayaan
                (kas + nilai aset) tertinggi menang. Permainan juga berakhir jika hanya satu pemain yang belum bangkrut.
              </p>
            </section>

            <section>
              <h3 className="mb-1 font-bold text-madu">Melempar Dadu</h3>
              <ul className="list-disc space-y-1 pl-5">
                <li>Tahan tombol <strong>Tahan Untuk Kocok</strong> atau tombol <strong>Spasi</strong>. Indikator bergerak bolak-balik.</li>
                <li>Lepas untuk melempar. Angka dadu mengikuti zona indikator: 1 sampai 5.</li>
                <li>Lepas tepat di <strong>zona bintang</strong> yang sempit untuk mendapat angka <strong>6</strong>.</li>
              </ul>
            </section>

            <section>
              <h3 className="mb-1 font-bold text-madu">Petak Papan</h3>
              <ul className="list-disc space-y-1 pl-5">
                <li><strong>MULAI:</strong> lewat atau singgah dapat gaji +Rp200rb. Singgah tepat di MULAI juga mengklaim seluruh <strong>Kas Daerah</strong>.</li>
                <li><strong>Destinasi & transportasi kosong:</strong> boleh dibeli.</li>
                <li><strong>Destinasi milik sendiri:</strong> upgrade bertahap Tanah Kosong → Homestay → Villa → Resor. Sewa naik menjadi {RENT_MULTIPLIERS.map((m) => `${m}×`).join(", ")} sewa dasar.</li>
                <li><strong>Transportasi:</strong> sewa dikali jumlah transportasi yang dimiliki pemiliknya.</li>
                <li><strong>Aset milik lawan:</strong> bayar sewa. Setelah itu kamu boleh mengambil alihnya seharga 2× nilai aset dan bangunannya.</li>
                <li><strong>Kesempatan / Dana Umum / Musibah:</strong> ambil kartu yang menambah atau mengurangi uang.</li>
                <li><strong>Pajak Wisata:</strong> bayar Rp100rb ke Kas Daerah.</li>
                <li><strong>Sound Horeg</strong> ({formatRupiahRb(rupiahToRb(SOUND_HOREG_FINE))}) dan <strong>Pos Jaga</strong> ({formatRupiahRb(rupiahToRb(ORMAS_TOLL))}): bayar, atau negosiasi dengan dadu. Hasil 4–6 lolos gratis; 1–3 melewatkan giliran berikutnya.</li>
                <li><strong>Parkir Liar:</strong> denda {formatRupiahRb(rupiahToRb(PARKIR_LIAR_FINE))} ke Kas Daerah.</li>
                <li>Jika uang habis saat membayar, pemain <strong>bangkrut</strong> dan semua asetnya kembali ke bank.</li>
              </ul>
            </section>

            <section>
              <h3 className="mb-1 font-bold text-madu">Transaksi (sebelum melempar)</h3>
              <ul className="list-disc space-y-1 pl-5">
                <li><strong>Kirim / Minta:</strong> kirim uang ke pemain lain, atau minta uang dengan persetujuannya.</li>
                <li><strong>Tukar Tanah:</strong> tukar satu aset dengan aset pemain lain; bangunan ikut berpindah.</li>
                <li><strong>Gadai:</strong> terima 50% harga awal. Aset yang digadai tidak menghasilkan sewa.</li>
                <li><strong>Tebus Gadai:</strong> bayar 110% nilai gadai untuk mengaktifkan aset kembali.</li>
              </ul>
            </section>

            <section>
              <h3 className="mb-1 font-bold text-madu">Kamera & Kontrol</h3>
              <ul className="list-disc space-y-1 pl-5">
                <li><strong>Mouse:</strong> klik kiri + tarik untuk memutar, klik kanan + tarik untuk menggeser, roda mouse untuk zoom.</li>
                <li><strong>Layar sentuh:</strong> satu jari untuk memutar, dua jari untuk geser dan zoom.</li>
                <li>Saat dadu dan bidak bergerak, kamera mengikuti otomatis lalu kembali ke posisi semula.</li>
                <li><strong>Keyboard:</strong> Spasi untuk melempar dadu, H untuk membuka/menutup bantuan ini, M untuk menyalakan/mematikan audio.</li>
                <li><strong>Audio:</strong> suara dadu dan bidak terdengar dari posisinya di papan 3D: makin keras saat kamera mendekat.</li>
              </ul>
            </section>
          </div>
        </Modal>
      )}

      {modal === "scores" && (
        <Modal
          title={finished && screen === "game" ? "Pemenang Jelajah Jatim!" : "Peringkat Terakhir"}
          onClose={() => setModal(null)}
        >
          {!latestResults ? (
            <p className="text-krem/55">Belum ada hasil permainan. Selesaikan satu permainan untuk melihat peringkat.</p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-krem/60">
                Permainan terakhir • {new Date(latestResults.finishedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })} • {latestResults.rounds} ronde
              </p>
              {latestResults.players.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-krem/10 bg-malam/60 px-3 py-2.5"
                >
                  <span className="flex items-center gap-2 font-semibold text-krem">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: p.color }} aria-hidden="true" />
                    #{idx + 1} {p.name} {p.bankrupt ? "(Bangkrut)" : ""}
                  </span>
                  <span className="text-tosca font-semibold">
                    {formatRupiahRb(p.netWorth)}
                  </span>
                </div>
              ))}
            </div>
          )}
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
                  <p className="flex items-center gap-2 font-semibold text-neon">
                    {item.kind && <EventBadge kind={item.kind} />}
                    <span>{item.time} — {item.title}</span>
                  </p>
                  <p className="text-krem/70 mt-0.5">{item.note}</p>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}

      {/* Confirmation before leaving an unfinished game through the "Menu" button */}
      {modal === "quit" && (
        <Modal title="Keluar ke Menu?" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <p>
              Permainan yang sedang berjalan akan dihentikan dan progresnya hilang.
              Hasilnya juga tidak masuk ke Peringkat.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setModal(null);
                  setScreen("landing");
                }}
                className="flex-1 rounded-lg bg-cabai px-4 py-2 font-bold text-krem"
              >
                Ya, Keluar
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => setModal(null)}
                className="flex-1 rounded-lg border border-krem/40 px-4 py-2"
              >
                Lanjut Main
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === "setup" && (
        <PlayerSetupModal
          defaultPlayers={INITIAL_PLAYERS}
          onStart={(names) => {
            resetGame(names);
            setScreen("game");
          }}
          onClose={() => setModal(null)}
        />
      )}

    </div>
  );
}
