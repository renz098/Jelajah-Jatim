// Amounts are in thousands of rupiah, matching the game state.
export const assetValue = (tile, ownership) => tile.price + (ownership.level || 0) * (tile.upgradeCost || 0);
export const mortgageValue = (tile) => Math.floor(tile.price / 2);
export const redemptionCost = (tile) => Math.ceil(mortgageValue(tile) * 11 / 10);
export const takeoverPrice = (tile, ownership) => assetValue(tile, ownership) * 2;

export function transfer(players, fromId, toId, amount) {
  const from = players.find((p) => p.id === fromId && !p.bankrupt);
  const to = players.find((p) => p.id === toId && !p.bankrupt);
  if (!from || !to || fromId === toId || !Number.isSafeInteger(amount) || amount <= 0 || from.cash < amount) return null;
  return players.map((p) => p.id === fromId ? { ...p, cash: p.cash - amount } : p.id === toId ? { ...p, cash: p.cash + amount } : p);
}

export function setMortgage(players, owners, tile, playerId, redeem = false) {
  const owner = owners[tile.id];
  const player = players.find((p) => p.id === playerId && !p.bankrupt);
  if (!owner || !player || owner.ownerId !== playerId || Boolean(owner.mortgaged) !== redeem) return null;
  const amount = redeem ? -redemptionCost(tile) : mortgageValue(tile);
  if (player.cash + amount < 0) return null;
  return { players: players.map((p) => p.id === playerId ? { ...p, cash: p.cash + amount } : p), owners: { ...owners, [tile.id]: { ...owner, mortgaged: !redeem } } };
}

export function swapProperties(owners, firstId, secondId, firstPlayer, secondPlayer) {
  const first = owners[firstId], second = owners[secondId];
  if (firstId === secondId || firstPlayer === secondPlayer || !first || !second || first.ownerId !== firstPlayer || second.ownerId !== secondPlayer || first.mortgaged || second.mortgaged) return null;
  return { ...owners, [firstId]: { ...first, ownerId: secondPlayer }, [secondId]: { ...second, ownerId: firstPlayer } };
}

export function takeover(players, owners, tile, buyerId) {
  const ownership = owners[tile.id];
  if (!ownership || ownership.ownerId === buyerId || ownership.mortgaged) return null;
  const cost = takeoverPrice(tile, ownership);
  const nextPlayers = transfer(players, buyerId, ownership.ownerId, cost);
  if (!nextPlayers) return null;
  return { players: nextPlayers, owners: { ...owners, [tile.id]: { ...ownership, ownerId: buyerId } }, cost };
}
