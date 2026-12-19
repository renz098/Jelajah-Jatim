export const INITIAL_PLAYERS = [
  {
    id: "p1",
    name: "Kamu",
    initials: "KM",
    color: "#FF8A3D",
    cash: 1500, // dalam ribuan (Rp1.500rb = Rp1,5 jt)
    position: 0,
    skipTurns: 0,
    bankrupt: false,
  },
  {
    id: "p2",
    name: "Raka",
    initials: "RK",
    color: "#2EC4B6",
    cash: 1500,
    position: 0,
    skipTurns: 0,
    bankrupt: false,
  },
  {
    id: "p3",
    name: "Sinta",
    initials: "ST",
    color: "#F4C95D",
    cash: 1500,
    position: 0,
    skipTurns: 0,
    bankrupt: false,
  },
];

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

// 24 petak mengelilingi papan 7x7 Monopoly Jawa Timur
export const BOARD_TILES = [
  // Sisi Bawah (0..6)
  { id: 0, name: "MULAI", region: "Surabaya", type: "start", assetKind: "start", price: 0, rent: 0, desc: "Lewat atau singgah dapat gaji +Rp200rb" },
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

export const KESEMPATAN_CARDS = [
  { title: "Promo Libur Panjang!", delta: 150, note: "Wisatawan membludak, terima +Rp150rb." },
  { title: "Macet Jalur Pantura", delta: -80, note: "Biaya operasional bengkak -Rp80rb." },
  { title: "Subsidi Pariwisata Jatim", delta: 120, note: "Dapat bantuan promosi +Rp120rb." },
  { title: "Perbaikan Akses Jalan", delta: -60, note: "Iuran perbaikan jalan -Rp60rb." },
  { title: "Viral Video Drone!", delta: 200, note: "Destinasi trending, dapat +Rp200rb." },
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
