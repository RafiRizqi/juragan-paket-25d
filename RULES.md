# AI AGENT ARCHITECTURAL RULES

1. **Tech Stack Lock:** Gunakan hanya Vite, React, TypeScript, Tailwind CSS, Zustand (state management), dan `@react-three/fiber` + `@react-three/drei`. Jangan menginstal library fisika berat (seperti Cannon/Rapier) untuk MVP.
2. **Pemisahan State & Visual:** Seluruh logika bisnis (perhitungan uang, validasi ukuran kardus, stok material, dan tahapan state packing) wajib berada di `src/store/useGameStore.ts`. Komponen di `src/scene/` hanya bertugas merender state tersebut.
3. **Konvensi Koordinat 2.5D:**
   - Kamera menggunakan `<OrthographicCamera>` dengan sudut isometrik tetap (misal posisi `[10, 10, 10]` menghadap `[0, 0, 0]`).
   - Sumbu `X` = kiri/kanan meja, Sumbu `Y` = atas/bawah (tinggi objek), Sumbu `Z` = depan/belakang.
   - Permukaan atas meja kerja berada tepat di `Y = 0`. Semua objek di atas meja diletakkan di `Y = tinggiObjek / 2`.
4. **Greybox First:** Jangan memuat tekstur eksternal `.png`/`.gltf` pada tahap MVP. Gunakan geometri primitif (`boxGeometry`, `cylinderGeometry`) dengan warna solid (`meshStandardMaterial`) yang kontras agar mudah dibedakan.
5. **Batas Ukuran File:** Jaga agar setiap file komponen maksimal ~150–200 baris. Jika mulai membesar, pecah menjadi sub-komponen kecil sebelum melanjutkan.