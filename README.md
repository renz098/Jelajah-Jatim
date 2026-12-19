# Jelajah Jatim

Game papan Monopoly 3D interaktif di web yang mengangkat tema destinasi wisata dan ikon transportasi di Jawa Timur. Dibangun menggunakan React, Three.js, Vite, dan Tailwind CSS dengan dukungan PWA.

## Fitur Utama

- **Papan 3D Interaktif (7×7 / 24 Petak)**: Dirender menggunakan Three.js dengan kontrol kamera `OrbitControls`, animasi dadu, bidak pemain, marker kepemilikan properti, dan objek 3D di setiap petak.
- **Destinasi Wisata & Transportasi Jawa Timur**: Jelajahi dan miliki aset seperti Jembatan Suramadu, Kawah Ijen, Taman Baluran, Gunung Bromo, Tumpak Sewu, Coban Rondo, Alun-Alun Batu, Kampung Jodipan, Pantai Balekambang, Gunung Kelud, Candi Penataran, Pantai Klayar, Telaga Ngebel, serta Stasiun Gubeng, Bandara Juanda, dan Pelabuhan Ketapang.
- **Sistem Properti & Upgrade**: Beli properti kosong dan tingkatkan levelnya secara bertahap dari **Tanah Kosong** → **Homestay** → **Villa** → **Resor** untuk menaikkan tarif sewa.
- **Kartu Aksi & Kas Daerah**: Dilengkapi petak **Kesempatan**, **Dana Umum**, dan **Pajak Wisata** yang terkumpul ke Kas Daerah.
- **Event Rintangan Lokal**: Hadapi kejadian tak terduga seperti **Macet Kena Sound Horeg**, **Parkir Liar**, dan **Pos Laskar Jaga Wilayah** (pilih bayar uang keamanan, negosiasi dengan dadu, atau kerja bakti).
- **Mode Permainan 12 Ronde**: Bermain bersama 3 pemain (`Kamu`, `Raka`, `Sinta`) dengan modal awal `Rp1,5 jt` (`Rp1.500rb`) hingga batas 12 ronde atau tersisa satu pemain aktif.
- **Dukungan PWA**: Dilengkapi `manifest.webmanifest` dan `sw.js` agar dapat dipasang di perangkat.

## Teknologi yang Digunakan

- **Frontend**: React 18, Vite 6
- **Grafis 3D**: Three.js (`OrbitControls`, `RoundedBoxGeometry`)
- **Styling & Ikon**: Tailwind CSS 3, Lucide React

## Struktur Proyek

```text
jelajah-jatim/
├── public/
│   ├── icons/icon.svg
│   ├── manifest.webmanifest
│   └── sw.js
├── src/
│   ├── components/
│   │   ├── game/          # GameStage, PlayerQueue, PhaseDock, EventBadge
│   │   ├── landing/       # HeroPanel, NightAlleyPreview
│   │   ├── layout/        # TopBar
│   │   └── ui/            # Button, Modal
│   ├── data/
│   │   └── mockGameState.js   # Data 24 petak, pemain awal, kartu Kesempatan & Dana Umum
│   ├── scene/
│   │   └── buildBoardObjects.js # Builder objek 3D papan, bidak, dadu, & marker
│   ├── App.jsx            # State utama permainan, aturan giliran, & transaksi
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.js
```

## Cara Menjalankan Secara Lokal

Pastikan **Node.js** dan **npm** sudah terpasang di sistem Anda.

1. **Clone repositori ini**
   ```bash
   git clone https://github.com/renz098/Jelajah-Jatim.git
   cd Jelajah-Jatim
   ```

2. **Install dependensi**
   ```bash
   npm install
   ```

3. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```
   Buka URL lokal yang ditampilkan di terminal (biasanya `http://localhost:5173`).

4. **Build untuk produksi**
   ```bash
   npm run build
   npm run preview
   ```
