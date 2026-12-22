export const INITIAL_PLAYERS = [
  {
    id: "p1",
    name: "Player 1",
    initials: "P1",
    color: "#FF8A3D",
    cash: 1500, // dalam ribuan (Rp1.500rb = Rp1,5 jt)
    position: 0,
    skipTurns: 0,
    bankrupt: false,
  },
  {
    id: "p2",
    name: "Player 2",
    initials: "P2",
    color: "#2EC4B6",
    cash: 1500,
    position: 0,
    skipTurns: 0,
    bankrupt: false,
  },
  {
    id: "p3",
    name: "Player 3",
    initials: "P3",
    color: "#F4C95D",
    cash: 1500,
    position: 0,
    skipTurns: 0,
    bankrupt: false,
  },
];

export const MAX_NAME_LENGTH = 16;

// Two-letter avatar text from a player name: "Player 1" -> "P1", "Budi Santoso" -> "BS", "Surya" -> "SU".
export function getInitials(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length >= 2
    ? [Array.from(words[0])[0], Array.from(words[1])[0]]
    : Array.from(words[0] || "?").slice(0, 2);
  return letters.join("").toUpperCase();
}

export const GROUP_COLORS = {
  madura: "#D97736",     // Coklat/Oranye (Madura & Banyuwangi)
  bromo: "#2EC4B6",      // Tosca (Bromo - Lumajang)
  malang: "#E63946",     // Merah (Malang & Batu)
  kediri: "#4361EE",     // Biru (Kediri - Blitar)
  pacitan: "#F4C95D",    // Kuning (Pacitan - Ponorogo)
  transport: "#64748B",  // Abu-abu (Stasiun/Pelabuhan/Bandara)
};

export const SOUND_HOREG_FINE = 200_000;
export const PARKIR_LIAR_FINE = 100_000;
export const ORMAS_TOLL = 150_000;

export function rupiahToRb(amount) {
  return amount / 1000;
}

// 24 petak dasar (papan lama 7x7). Digabung dengan EXPANSION_TILES di bawah menjadi 48 petak (papan 13x13).
const BASE_TILES = [
  // Sisi Bawah (0..6)
  { id: 0, name: "MULAI", region: "Surabaya", type: "start", assetKind: "start", price: 0, rent: 0, desc: "Lewat atau singgah dapat gaji +Rp200rb; singgah tepat di MULAI juga mengklaim Kas Daerah" },
  { id: 1, name: "Jembatan Suramadu", region: "Madura", type: "property", group: "madura", assetKind: "bridge", price: 180, rent: 30, upgradeCost: 100 },
  { id: 2, name: "Dana Umum", region: "Kas Daerah", type: "chest", assetKind: "chest", price: 0, rent: 0, desc: "Ambil kartu Dana Umum" },
  { id: 3, name: "Kawah Ijen", region: "Banyuwangi", type: "property", group: "madura", assetKind: "volcano", price: 220, rent: 36, upgradeCost: 120 },
  { id: 4, name: "Stasiun Gubeng", region: "Surabaya", type: "transport", group: "transport", assetKind: "train", price: 250, rent: 50, upgradeCost: 0 },
  { id: 5, name: "Taman Baluran", region: "Situbondo", type: "property", group: "madura", assetKind: "savanna", price: 240, rent: 40, upgradeCost: 120 },
  { id: 6, name: "Macet Kena Sound Horeg", region: "Jalan Raya", type: "trap", trapKind: "soundHoreg", assetKind: "soundHoreg", price: 0, rent: 0, desc: "Jalan tersendat, konvoi sound horeg lewat. Bayar buat ear plug dan es teh." },

  // Sisi Kiri (7..12)
  { id: 7, name: "Gunung Bromo", region: "Probolinggo", type: "property", group: "bromo", assetKind: "volcano", price: 300, rent: 55, upgradeCost: 150 },
  { id: 8, name: "Kesempatan", region: "Kartu Aksi", type: "chance", assetKind: "chance", price: 0, rent: 0, desc: "Ambil kartu Kesempatan" },
  { id: 9, name: "Tumpak Sewu", region: "Lumajang", type: "property", group: "bromo", assetKind: "waterfall", price: 320, rent: 60, upgradeCost: 150 },
  { id: 10, name: "Coban Rondo", region: "Malang", type: "property", group: "bromo", assetKind: "waterfall", price: 280, rent: 50, upgradeCost: 140 },
  { id: 11, name: "Pajak Wisata", region: "Retribusi", type: "tax", assetKind: "tax", price: 0, rent: 100, desc: "Bayar retribusi wisata Rp100rb ke Kas Daerah" },
  { id: 12, name: "Parkir Liar", region: "Pinggir Jalan", type: "trap", trapKind: "parkingLiar", assetKind: "parkingLiar", price: 0, rent: 0, desc: "Ada juru parkir dadakan. Katanya cuma 'seikhlasnya'." },

  // Sisi Atas (13..18)
  { id: 13, name: "Alun-Alun Batu", region: "Kota Batu", type: "property", group: "malang", assetKind: "ferris", price: 340, rent: 65, upgradeCost: 160 },
  { id: 14, name: "Kampung Jodipan", region: "Malang", type: "property", group: "malang", assetKind: "colorful", price: 320, rent: 60, upgradeCost: 160 },
  { id: 15, name: "Bandara Juanda", region: "Sidoarjo", type: "transport", group: "transport", assetKind: "plane", price: 250, rent: 50, upgradeCost: 0 },
  { id: 16, name: "Pantai Balekambang", region: "Malang", type: "property", group: "malang", assetKind: "beach", price: 360, rent: 70, upgradeCost: 180 },
  { id: 17, name: "Gunung Kelud", region: "Kediri", type: "property", group: "kediri", assetKind: "volcano", price: 380, rent: 75, upgradeCost: 180 },
  { id: 18, name: "Pos Laskar Jaga Wilayah", region: "Pos Jaga Fiktif", type: "trap", trapKind: "ormas", assetKind: "ormas", price: 0, rent: 0, desc: "Pos jaga wilayah. Mau lewat? Salaman dulu, rek." },

  // Sisi Kanan (19..23)
  { id: 19, name: "Candi Penataran", region: "Blitar", type: "property", group: "kediri", assetKind: "temple", price: 400, rent: 80, upgradeCost: 200 },
  { id: 20, name: "Dana Umum", region: "Kas Daerah", type: "chest", assetKind: "chest", price: 0, rent: 0, desc: "Ambil kartu Dana Umum" },
  { id: 21, name: "Pantai Klayar", region: "Pacitan", type: "property", group: "pacitan", assetKind: "beach", price: 440, rent: 90, upgradeCost: 220 },
  { id: 22, name: "Pelabuhan Ketapang", region: "Banyuwangi", type: "transport", group: "transport", assetKind: "ship", price: 250, rent: 50, upgradeCost: 0 },
  { id: 23, name: "Telaga Ngebel", region: "Ponorogo", type: "property", group: "pacitan", assetKind: "lake", price: 480, rent: 100, upgradeCost: 240 },
];

const EXPANSION_TILES = [
  { name: "Pantai Papuma", region: "Jember", type: "property", group: "madura", assetKind: "beach", price: 190, rent: 32, upgradeCost: 100 },
  { name: "Kesempatan", region: "Kartu Aksi", type: "chance", assetKind: "chance", price: 0, rent: 0, desc: "Ambil kartu Kesempatan" },
  { name: "Air Terjun Madakaripura", region: "Probolinggo", type: "property", group: "bromo", assetKind: "waterfall", price: 260, rent: 44, upgradeCost: 130 },
  { name: "Dana Umum", region: "Kas Daerah", type: "chest", assetKind: "chest", price: 0, rent: 0, desc: "Ambil kartu Dana Umum" },
  { name: "Taman Nasional Alas Purwo", region: "Banyuwangi", type: "property", group: "madura", assetKind: "savanna", price: 270, rent: 46, upgradeCost: 135 },
  { name: "Terminal Purabaya", region: "Sidoarjo", type: "transport", group: "transport", assetKind: "train", price: 230, rent: 45, upgradeCost: 0 },
  { name: "Pantai Watu Ulo", region: "Jember", type: "property", group: "madura", assetKind: "beach", price: 250, rent: 42, upgradeCost: 125 },
  { name: "Pajak Wisata", region: "Retribusi", type: "tax", assetKind: "tax", price: 0, rent: 100, desc: "Bayar retribusi wisata Rp100rb ke Kas Daerah" },
  { name: "Ranu Kumbolo", region: "Lumajang", type: "property", group: "bromo", assetKind: "lake", price: 330, rent: 58, upgradeCost: 165 },
  { name: "Dana Umum", region: "Kas Daerah", type: "chest", assetKind: "chest", price: 0, rent: 0, desc: "Ambil kartu Dana Umum" },
  { name: "Museum Angkut", region: "Kota Batu", type: "property", group: "malang", assetKind: "train", price: 350, rent: 66, upgradeCost: 175 },
  { name: "Kesempatan", region: "Kartu Aksi", type: "chance", assetKind: "chance", price: 0, rent: 0, desc: "Ambil kartu Kesempatan" },
  { name: "Taman Safari Prigen", region: "Pasuruan", type: "property", group: "malang", assetKind: "savanna", price: 370, rent: 72, upgradeCost: 185 },
  { name: "Stasiun Malang", region: "Malang", type: "transport", group: "transport", assetKind: "train", price: 260, rent: 52, upgradeCost: 0 },
  { name: "Pantai Boom", region: "Banyuwangi", type: "property", group: "madura", assetKind: "beach", price: 290, rent: 50, upgradeCost: 145 },
  { name: "Dana Umum", region: "Kas Daerah", type: "chest", assetKind: "chest", price: 0, rent: 0, desc: "Ambil kartu Dana Umum" },
  { name: "Coban Rondo", region: "Malang", type: "property", group: "malang", assetKind: "waterfall", price: 390, rent: 78, upgradeCost: 195 },
  { name: "Pajak Wisata", region: "Retribusi", type: "tax", assetKind: "tax", price: 0, rent: 100, desc: "Bayar retribusi wisata Rp100rb ke Kas Daerah" },
  { name: "Goa Gong", region: "Pacitan", type: "property", group: "pacitan", assetKind: "temple", price: 410, rent: 82, upgradeCost: 205 },
  { name: "Kesempatan", region: "Kartu Aksi", type: "chance", assetKind: "chance", price: 0, rent: 0, desc: "Ambil kartu Kesempatan" },
  { name: "Telaga Sarangan", region: "Magetan", type: "property", group: "pacitan", assetKind: "lake", price: 430, rent: 86, upgradeCost: 215 },
  { name: "Pelabuhan Tanjung Perak", region: "Surabaya", type: "transport", group: "transport", assetKind: "ship", price: 280, rent: 56, upgradeCost: 0 },
  { name: "Kampung Warna-Warni", region: "Malang", type: "property", group: "malang", assetKind: "colorful", price: 450, rent: 92, upgradeCost: 225 },
  { name: "Dana Umum", region: "Kas Daerah", type: "chest", assetKind: "chest", price: 0, rent: 0, desc: "Ambil kartu Dana Umum" },
];

// Pertahankan petak lama pada setiap posisi genap, lalu sisipkan 24 petak baru.
// Papan perimeter 13x13 memiliki 48 petak, termasuk empat sudut.
export const BOARD_TILES = BASE_TILES.flatMap((tile, index) => [
  { ...tile, id: index * 2 },
  { ...EXPANSION_TILES[index], id: index * 2 + 1 },
]).map((tile) => tile.type === "chest" && [4, 19, 47].includes(tile.id)
  ? { ...tile, name: "Musibah", region: "Kartu Musibah", type: "misfortune", assetKind: "chest", desc: "Ambil kartu Musibah" }
  : tile);

export const MUSIBAH_CARDS = [
  { title: "Hujan Lebat", delta: -100, note: "Perbaikan fasilitas wisata -Rp100rb." },
  { title: "Kendaraan Mogok", delta: -120, note: "Bayar biaya bengkel -Rp120rb." },
  { title: "Jalan Ditutup", delta: -80, note: "Biaya rute alternatif -Rp80rb." },
  { title: "Fasilitas Rusak", delta: -150, note: "Biaya perbaikan -Rp150rb." },
  { title: "Cuaca Buruk", delta: -60, note: "Biaya pembatalan perjalanan -Rp60rb." },
  { title: "Jembatan Dialihkan", delta: -90, note: "Biaya perjalanan tambahan -Rp90rb." },
  { title: "Peralatan Wisata Rusak", delta: -130, note: "Ganti perlengkapan -Rp130rb." },
  { title: "Banjir di Jalan", delta: -75, note: "Biaya perjalanan memutar -Rp75rb." },
];

export const KESEMPATAN_CARDS = [
  { title: "Promo Libur Panjang!", delta: 150, note: "Wisatawan membludak, terima +Rp150rb." },
  { title: "Oleh-oleh Laris", delta: 100, note: "Produk lokal terjual habis, terima +Rp100rb." },
  { title: "Subsidi Pariwisata Jatim", delta: 120, note: "Dapat bantuan promosi +Rp120rb." },
  { title: "Festival Budaya", delta: 90, note: "Pengunjung festival ramai, terima +Rp90rb." },
  { title: "Viral Video Drone!", delta: 200, note: "Destinasi trending, dapat +Rp200rb." },
  { title: "Barang Bekas Laku", delta: 300, note: "Jual barang di marketplace, terima +Rp300rb." },
  { title: "Panen Buah Melimpah", delta: 80, note: "Hasil kebun laku, terima +Rp80rb." },
  { title: "Hadiah Lomba Foto", delta: 125, note: "Menang lomba foto wisata, terima +Rp125rb." },
];

export const DANA_UMUM_CARDS = [
  { title: "Bagi Hasil Koperasi", delta: 100, note: "Terima dividen tahunan +Rp100rb." },
  { title: "Pajak Kendaraan Dinas", delta: -90, note: "Bayar pajak -Rp90rb ke Kas Daerah.", toPool: true },
  { title: "Festival Kuliner Jatim", delta: 140, note: "Stand ramai pengunjung +Rp140rb." },
  { title: "Sumbangan Kebersihan", delta: -50, note: "Bayar iuran kebersihan -Rp50rb.", toPool: true },
  { title: "Refund Tiket Kereta", delta: 75, note: "Pengembalian dana +Rp75rb." },
];

export function formatRupiahRb(amount) {
  if (amount >= 1000) {
    const jt = (amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 2).replace(".", ",");
    return `Rp${jt} jt`;
  }
  return `Rp${amount}rb`;
}
