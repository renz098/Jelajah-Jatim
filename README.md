# Jelajah Jatim

Game papan Monopoly 3D interaktif di web yang mengangkat tema destinasi wisata dan ikon transportasi di Jawa Timur. Dibangun menggunakan React, Three.js, Vite, dan Tailwind CSS dengan dukungan PWA.

## Fitur Utama

- **Papan 3D Interaktif (13×13 / 48 Petak)**: Perimeter papan memiliki 48 petak termasuk empat sudut. Three.js merender papan, bidak, dadu, kamera `OrbitControls`, dan marker kepemilikan.
- **Foto Destinasi di Permukaan Petak**: Foto berlisensi ditampilkan pada petak properti dan transportasi; sumber dan kredit ada di `public/images/destinasi/KREDIT.md`. Pantai Boom masih memakai ilustrasi sementara.
- **Sistem Properti & Upgrade**: Beli properti kosong dan tingkatkan levelnya secara bertahap dari **Tanah Kosong** → **Homestay** → **Villa** → **Resor** untuk menaikkan tarif sewa.
- **Transaksi Lokal**: Sebelum melempar, pemain dapat mengirim atau meminta uang, menukar aset dengan persetujuan pemain lain, serta menggadaikan dan menebus aset. Gadai memberikan 50% harga awal; biaya tebus adalah 110% nilai gadai. Aset yang digadai tidak menghasilkan sewa dan harus ditebus sebelum ditukar atau diambil alih.
- **Ambil Alih Aset**: Setelah membayar sewa, pemain dapat membeli aset lawan seharga dua kali jumlah harga awal dan nilai bangunan, dibayar kepada pemilik. Bangunan ikut berpindah.
- **Kamera Animasi**: Kamera mendekati dadu saat animasi lemparan dan mengikuti bidak saat bergerak, lalu kembali ke posisi semula. Pemain tetap dapat mengontrol kamera setelah animasi.
- **Kartu Aksi & Kas Daerah**: Dilengkapi petak **Kesempatan**, **Musibah**, **Dana Umum**, dan **Pajak Wisata**. Pajak, denda, dan sebagian kartu masuk ke Kas Daerah; pemain yang singgah tepat di **MULAI** mengklaim seluruh isi Kas Daerah. Kartu ditampilkan ketika pemain mendarat.
- **Event Rintangan Lokal**: Di Sound Horeg dan Pos Ormas, pilih membayar atau mengambil risiko negosiasi. Negosiasi gagal membuat pemain melewatkan giliran berikutnya. Parkir Liar mengenakan denda tanpa memindahkan pemain ke MULAI.
- **Timing Dadu**: Tahan tombol kocok atau **Spasi**. Angka 6 hanya didapat saat indikator berada pada zona bintang yang sempit; zona lain menghasilkan angka 1–5.
- **Bantuan Dalam Game**: Tombol **Bantuan** atau tombol **H** membuka petunjuk lengkap: aturan petak, transaksi, dan kontrol kamera.
- **Audio 3D**: Musik latar dan 11 efek suara lewat sistem audio Three.js (`AudioListener` di kamera). Suara dadu dan bidak memakai `PositionalAudio`, jadi terdengar dari posisinya di papan. Tombol audio atau tombol **M** untuk bisu; pilihan disimpan. Kredit ada di `public/audio/KREDIT.md`.
- **Mode Permainan 12 Ronde**: Bermain bersama 3 pemain di satu layar. Sebelum mulai, setiap pemain dapat mengganti namanya (bawaan `Player 1`, `Player 2`, `Player 3`). Modal awal `Rp1,5 jt` (`Rp1.500rb`); permainan berlangsung hingga 12 ronde atau sampai tersisa satu pemain aktif.
- **Peringkat Terakhir**: Menu **Peringkat** menampilkan hasil permainan terakhir yang selesai (disimpan di perangkat). Sebelum ada permainan yang selesai, peringkat masih kosong.
- **Dukungan PWA**: Dilengkapi `manifest.webmanifest` dan `sw.js` agar dapat dipasang di perangkat.

## Teknologi yang Digunakan

- **Frontend**: React 18, Vite 6
- **Grafis & Audio 3D**: Three.js (`OrbitControls`, `RoundedBoxGeometry`, `AudioListener`, `PositionalAudio`)
- **Styling & Ikon**: Tailwind CSS 3, Lucide React

## Struktur Proyek

```text
jelajah-jatim/
├── public/
│   ├── audio/         # bgm/, sfx/, KREDIT.md
│   ├── icons/icon.svg
│   ├── manifest.webmanifest
│   └── sw.js
├── src/
│   ├── audio/
│   │   └── soundManager.js  # Listener, pemuatan, dan pemutaran BGM + SFX
│   ├── components/
│   │   ├── game/          # GameStage, PlayerQueue, PhaseDock, TransactionModal, EventBadge
│   │   └── ui/            # Modal
│   ├── data/
│   │   └── mockGameState.js   # Data 48 petak, pemain awal, kartu Kesempatan & Dana Umum
│   ├── game/
│   │   └── economy.js     # Rumus gadai, tebus, ambil alih, transfer, dan tukar aset
│   ├── scene/
│   │   └── buildBoardObjects.js # Builder papan 3D dan ilustrasi datar aset di tekstur petak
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
