# PRD: JURAGAN PAKET 2.5D (MVP PHASE 1)

## 1. Core Gameplay Loop (State Machine)
Setiap pesanan melewati 6 tahap berurutan (`PackingStep`):
1. `IDLE`: Menunggu pemain mengambil pesanan baru dari daftar antrean.
2. `SELECT_BOX`: Pemain memilih ukuran kardus (`S`, `M`, atau `L`) sesuai total volume barang pada pesanan.
3. `INSERT_ITEMS`: Pemain mengklik barang-barang yang diminta di pesanan untuk memasukkannya ke dalam kardus.
4. `WRAP_BUBBLE`: Wajib dilakukan jika pesanan mengandung barang bertag `fragile` (pecah belah/elektronik). Opsional untuk barang biasa.
5. `SEAL_TAPE`: Menutup kardus dan merekatkan lakban di bagian atas.
6. `PRINT_LABEL`: Menempelkan resi pengiriman dan mengirim paket ke keranjang kurir (`DISPATCHED`).

## 2. Sistem Penilaian & Ekonomi
- **Modal Awal:** Rp 100.000.
- **Biaya Material per Paket:** Kardus S (Rp 1.500), Kardus M (Rp 3.000), Kardus L (Rp 5.000), Bubble Wrap (Rp 1.000), Lakban & Resi (Rp 500).
- **Kondisi Penalti (Mengurangi Pembayaran & Reputasi):**
  - Kardus terlalu kecil: Tidak bisa menutup paket (harus ganti kardus, biaya kardus sebelumnya hangus).
  - Kardus terlalu besar (misal barang muat di `S` tapi pakai `L`): Kena potongan ongkir dimensi (-Rp 3.000).
  - Barang `fragile` tidak diberi `bubble wrap`: Komplain pelanggan (pembayaran dipotong 50% dan reputasi turun -10).

## 3. Ruang Lingkup MVP (Deliverable Awal)
- 1 Ruangan diorama 2.5D (lantai, 2 dinding latar belakang, 1 meja packing utama, 1 keranjang paket siap kirim di sisi kanan meja).
- 6 jenis barang di `src/data/catalog.ts` (kombinasi ukuran `1`, `2`, `3` dan status `fragile: boolean`).
- Generator pesanan acak berisi 1–3 item per resi.
- HUD minimalis: Saldo, Reputasi, Kartu Resi Aktif, dan Panel Tombol Aksi sesuai tahap aktif.