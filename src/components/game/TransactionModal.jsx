import { useState } from "react";
import { Modal } from "../ui/Modal";
import { BOARD_TILES, formatRupiahRb } from "../../data/mockGameState";
import { mortgageValue, redemptionCost } from "../../game/economy";

const labels = { transfer: "Kirim / Minta Uang", swap: "Tukar Tanah", mortgage: "Gadai Kota", redeem: "Tebus Gadai" };

export function TransactionModal({ type, activePlayer, players, owners, onClose, onSubmit, error }) {
  const [other, setOther] = useState("");
  const [amount, setAmount] = useState("");
  const [direction, setDirection] = useState("send");
  const [myTile, setMyTile] = useState("");
  const [theirTile, setTheirTile] = useState("");
  const [confirming, setConfirming] = useState(false);
  const others = players.filter((p) => p.id !== activePlayer.id && !p.bankrupt);
  const own = Object.entries(owners).filter(([, v]) => v.ownerId === activePlayer.id);
  const their = Object.entries(owners).filter(([, v]) => v.ownerId === other && !v.mortgaged);
  const inputClass = "w-full rounded-lg border-2 border-krem/30 bg-malam px-3 py-2 text-krem";
  const tileOptions = (entries) => entries.map(([id, info]) => (
    <option key={id} value={id}>{BOARD_TILES[Number(id)].name} {info.mortgaged ? "(Digadai)" : ""}</option>
  ));
  const selected = myTile !== "" ? BOARD_TILES[Number(myTile)] : null;
  const submit = () => {
    if (!confirming && (type === "swap" || (type === "transfer" && direction === "request"))) {
      setConfirming(true);
      return;
    }
    onSubmit({ other, amount: Number(amount), direction, myTile, theirTile });
  };
  return (
    <Modal title={labels[type]} onClose={onClose}>
      <div className="space-y-3">
        {confirming ? (
          <p>Konfirmasi oleh <strong>{others.find((p) => p.id === other)?.name || "pemain terkait"}</strong>: {type === "swap" ? "setuju menukar kedua aset beserta bangunannya?" : "setuju mengirim uang kepada pemain aktif?"}</p>
        ) : (
          <>
            {(type === "transfer" || type === "swap") && (
              <label className="block space-y-1">Pemain lain
                <select className={inputClass} value={other} onChange={(e) => { setOther(e.target.value); setTheirTile(""); }}>
                  <option value="">Pilih pemain</option>{others.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            )}
            {type === "transfer" && (
              <>
                <select className={inputClass} value={direction} onChange={(e) => setDirection(e.target.value)}>
                  <option value="send">Kirim uang</option><option value="request">Minta uang</option>
                </select>
                <label className="block space-y-1">Jumlah dalam ribuan rupiah
                  <input className={inputClass} type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Contoh: 100 untuk Rp100rb" />
                </label>
              </>
            )}
            {type !== "transfer" && (
              <label className="block space-y-1">Aset milik {activePlayer.name}
                <select className={inputClass} value={myTile} onChange={(e) => setMyTile(e.target.value)}>
                  <option value="">Pilih aset</option>{tileOptions(own.filter(([, info]) => type === "redeem" ? info.mortgaged : !info.mortgaged))}
                </select>
              </label>
            )}
            {type === "swap" && (
              <label className="block space-y-1">Aset pemain lain
                <select className={inputClass} value={theirTile} onChange={(e) => setTheirTile(e.target.value)}>
                  <option value="">Pilih aset</option>{tileOptions(their)}
                </select>
                <span className="block text-xs opacity-70">Bangunan ikut berpindah. Aset yang digadai harus ditebus sebelum ditukar.</span>
              </label>
            )}
            {selected && type === "mortgage" && <p>Terima {formatRupiahRb(mortgageValue(selected))}. Aset tetap milikmu, tetapi tidak menghasilkan sewa sampai ditebus.</p>}
            {selected && type === "redeem" && <p>Biaya tebus {formatRupiahRb(redemptionCost(selected))}, termasuk biaya 10% dari nilai gadai.</p>}
          </>
        )}
        {error && <p className="text-red-300" role="alert">{error}</p>}
        <div className="flex gap-2">
          <button type="button" className="rounded-lg bg-madu px-4 py-2 font-bold text-malam disabled:opacity-40" disabled={type === "transfer" ? !other || !amount : type === "swap" ? !other || !myTile || !theirTile : !myTile} onClick={submit}>{confirming ? "Setuju" : type === "swap" ? "Minta persetujuan" : "Lanjutkan"}</button>
          <button type="button" className="rounded-lg border border-krem/40 px-4 py-2" onClick={confirming ? () => setConfirming(false) : onClose}>{confirming ? "Tolak" : "Batal"}</button>
        </div>
      </div>
    </Modal>
  );
}
