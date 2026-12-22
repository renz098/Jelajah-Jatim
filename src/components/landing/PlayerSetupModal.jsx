import { useState } from "react";
import { Modal } from "../ui/Modal";
import { MAX_NAME_LENGTH } from "../../data/mockGameState";

// Shown after "Main Lokal": each player can rename themselves before the game starts.
// Inputs start with the default names ("Player 1", ...); an empty name falls back to the default.
export function PlayerSetupModal({ defaultPlayers, onStart, onClose }) {
  const [names, setNames] = useState(() => defaultPlayers.map((p) => p.name));

  const setName = (index, value) =>
    setNames((current) => current.map((name, i) => (i === index ? value : name)));

  const submit = (event) => {
    event.preventDefault();
    onStart(names.map((name, i) => name.trim() || defaultPlayers[i].name));
  };

  return (
    <Modal title="Nama Pemain" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <p>Ganti nama setiap pemain, atau biarkan nama bawaan.</p>
        {defaultPlayers.map((player, index) => (
          <label key={player.id} className="flex items-center gap-3">
            <span
              className="h-8 w-8 shrink-0 rounded-full border-2 border-malam"
              style={{ backgroundColor: player.color }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={names[index]}
              maxLength={MAX_NAME_LENGTH}
              onChange={(e) => setName(index, e.target.value)}
              onFocus={(e) => e.target.select()}
              autoFocus={index === 0}
              aria-label={`Nama pemain ${index + 1}`}
              placeholder={player.name}
              className="w-full rounded-lg border-2 border-krem/30 bg-malam px-3 py-2 text-krem"
            />
          </label>
        ))}
        <div className="flex gap-2 pt-1">
          <button type="submit" className="flex-1 rounded-lg bg-madu px-4 py-2 font-bold text-malam">
            Mulai Main
          </button>
          <button type="button" onClick={onClose} className="rounded-lg border border-krem/40 px-4 py-2">
            Batal
          </button>
        </div>
      </form>
    </Modal>
  );
}
