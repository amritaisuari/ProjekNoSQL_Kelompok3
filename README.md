# Sistem Penyewaan Peralatan Camping Berbasis MongoDB

**Proyek NoSQL – Basis Data Lanjutan | Kelompok 3**

## 1. Deskripsi Proyek

Proyek ini merupakan implementasi basis data NoSQL untuk Sistem Penyewaan Peralatan Camping menggunakan MongoDB. Basis data `db_camping` terdiri atas lima koleksi, yaitu `cabang`, `anggota`, `peralatan`, `penyewaan`, dan `ulasan`. Pemodelan dokumen menggunakan pendekatan *embedding* dan *referencing* sesuai kebutuhan penyimpanan dan akses data.

Implementasi meliputi pembuatan koleksi dan validator, pembangkitan data, operasi CRUD, aggregation pipeline, penerapan indeks, serta pengujian fungsionalitas dan konsistensi data.

Lingkungan pengembangan menggunakan MongoDB Atlas M0 (ClusterCamping, AWS Singapore), MongoDB 8.0.39, MongoDB Shell (mongosh) 2.14.3, MongoDB Database Tools 100.20.1, JavaScript, Visual Studio Code, serta Git dan GitHub.

Repositori: https://github.com/amritaisuari/ProjekNoSQL_Kelompok3

## 2. Struktur Proyek

```text
ProjekNoSQL_Kelompok3/
├── README.md
├── log_kontribusi.md
├── skrip/
│   ├── 01_schema.js
│   ├── 02_seed.js
│   ├── 03_crud.js
│   ├── 04_aggregation.js
│   ├── 05_indeks_explain.js
│   └── 06_pengujian.js
├── dump/
│   └── db_camping/
│       ├── anggota.bson
│       ├── anggota.metadata.json
│       ├── cabang.bson
│       ├── cabang.metadata.json
│       ├── peralatan.bson
│       ├── peralatan.metadata.json
│       ├── penyewaan.bson
│       ├── penyewaan.metadata.json
│       ├── ulasan.bson
│       └── ulasan.metadata.json
└── bukti/
```

Direktori `skrip/` berisi skrip implementasi, `dump/` berisi cadangan basis data dalam format BSON beserta metadata koleksi, dan `bukti/` berisi dokumentasi hasil implementasi dan pengujian. File `log_kontribusi.md` memuat catatan kontribusi anggota kelompok.

## 3. Prasyarat

- [MongoDB Community Server](https://www.mongodb.com/try/download/community) versi 8.0 atau klaster MongoDB Atlas yang dapat diakses.
- [MongoDB Shell (mongosh)](https://www.mongodb.com/try/download/shell).
- [MongoDB Database Tools](https://www.mongodb.com/try/download/database-tools) untuk pencadangan (`mongodump`), pemulihan (`mongorestore`), dan pembacaan dokumen BSON (`bsondump`). Versi yang digunakan adalah 100.20.1.

Ekstrak paket proyek dan buka terminal pada direktori utama yang berisi file `README.md`. Pemeriksaan dapat dilakukan melalui eksekusi skrip (Bagian 4) atau pemulihan cadangan (Bagian 5). Untuk kedua cara tersebut, pastikan layanan MongoDB lokal telah berjalan pada port 27017 dan basis data `db_camping` pada lingkungan pengujian masih kosong. Pembacaan file BSON secara langsung (Bagian 6) hanya memerlukan MongoDB Database Tools dan tidak memerlukan koneksi ke server MongoDB.

Pemeriksaan versi alat:

```powershell
mongosh --version
mongodump --version
mongorestore --version
bsondump --version
```

## 4. Implementasi melalui Eksekusi Skrip

### 4.1 Pengujian Koneksi

```powershell
mongosh "mongodb://localhost:27017/db_camping" --eval "db.runCommand({ ping: 1 })"
```

Respons `{ ok: 1 }` menunjukkan bahwa koneksi berhasil dilakukan.

### 4.2 Urutan Eksekusi

Jalankan keenam skrip secara berurutan melalui terminal dari direktori utama proyek. Setiap skrip dijalankan setelah tahap sebelumnya selesai.

```powershell
mongosh "mongodb://localhost:27017/db_camping" --file "skrip/01_schema.js"
mongosh "mongodb://localhost:27017/db_camping" --file "skrip/02_seed.js"
mongosh "mongodb://localhost:27017/db_camping" --file "skrip/03_crud.js"
mongosh "mongodb://localhost:27017/db_camping" --file "skrip/04_aggregation.js"
mongosh "mongodb://localhost:27017/db_camping" --file "skrip/05_indeks_explain.js"
mongosh "mongodb://localhost:27017/db_camping" --file "skrip/06_pengujian.js"
```

Apabila menggunakan MongoDB Atlas, URI lokal dapat diganti dengan URI klaster pengujian yang memiliki hak akses untuk menjalankan seluruh operasi. Pemeriksaan melalui MongoDB lokal tidak memerlukan akun Atlas kelompok.

| Skrip | Fungsi |
| --- | --- |
| `01_schema.js` | Membuat lima koleksi, menerapkan schema validation, dan menguji penolakan dokumen tidak valid. |
| `02_seed.js` | Memigrasikan data awal UTS dan membangkitkan data sintetis menggunakan algoritma Mulberry32 dengan fixed seed 2026. |
| `03_crud.js` | Menjalankan 15 operasi CRUD (3 Create, 6 Read, 4 Update, dan 2 Delete). |
| `04_aggregation.js` | Menjalankan tujuh aggregation pipeline dan verifikasi konsistensi hasil agregasi. |
| `05_indeks_explain.js` | Membuat empat indeks dan mengevaluasi kinerja query sebelum dan sesudah penerapan indeks. |
| `06_pengujian.js` | Menjalankan 15 kasus uji (11 positif dan 4 negatif). |

Penolakan dokumen tidak valid pada kasus uji negatif merupakan hasil yang diharapkan. Eksekusi dapat dilanjutkan apabila hasil setiap tahap sesuai dengan skenario pengujian dan tidak terdapat galat yang tidak diharapkan.

## 5. Pencadangan dan Pemulihan Basis Data

### 5.1 Hasil Pencadangan

Pencadangan basis data `db_camping` dilakukan pada 13 Desember 2026 menggunakan `mongodump` versi 100.20.1. Seluruh 14.012 dokumen dari lima koleksi berhasil dicadangkan ke direktori `dump/db_camping/` tanpa mengubah data pada MongoDB Atlas.

File `.bson` menyimpan dokumen dalam format biner, sedangkan file `.metadata.json` menyimpan konfigurasi koleksi, termasuk validator dan indeks. Seluruh file yang dihasilkan oleh proses pencadangan dipertahankan dalam direktori `dump/`.

### 5.2 Pemulihan Basis Data

Pemulihan basis data merupakan alternatif pemeriksaan tanpa menjalankan seluruh proses implementasi dari awal.

Gunakan lingkungan MongoDB pengujian dengan basis data tujuan yang kosong. Jalankan perintah berikut melalui terminal pada direktori utama proyek:

```powershell
mongorestore --uri="mongodb://localhost:27017" --nsInclude="db_camping.*" --stopOnError "dump/"
```

Proses pemulihan mencakup dokumen, konfigurasi validator, dan indeks yang tersimpan dalam metadata cadangan. Setelah proses selesai, hasil pemulihan dapat diperiksa melalui MongoDB Shell atau MongoDB Compass.

## 6. Melihat Isi Dokumen BSON

File BSON tidak dapat dibaca secara langsung menggunakan text editor karena menggunakan format biner. Isi dokumen dapat diperiksa dengan `bsondump` tanpa melakukan pemulihan basis data atau mengakses MongoDB Atlas.

### 6.1 Menampilkan Dokumen melalui Terminal

Contoh untuk menampilkan isi koleksi anggota:

```powershell
bsondump --pretty "dump/db_camping/anggota.bson"
```

Perintah yang sama dapat digunakan untuk koleksi lainnya dengan menyesuaikan nama file BSON.

### 6.2 Menyimpan Dokumen dalam Format Teks JSON

Untuk membaca seluruh dokumen melalui Visual Studio Code atau text editor lainnya, jalankan perintah berikut dari direktori utama proyek:

```powershell
bsondump --pretty --outFile="cabang.json" "dump/db_camping/cabang.bson"
bsondump --pretty --outFile="anggota.json" "dump/db_camping/anggota.bson"
bsondump --pretty --outFile="peralatan.json" "dump/db_camping/peralatan.bson"
bsondump --pretty --outFile="penyewaan.json" "dump/db_camping/penyewaan.bson"
bsondump --pretty --outFile="ulasan.json" "dump/db_camping/ulasan.bson"
```

Kelima file hasil konversi dapat dibuka melalui text editor. Keluaran `bsondump` berupa rangkaian dokumen Extended JSON, bukan satu array JSON. Konversi ini hanya digunakan untuk membaca isi dokumen, tidak mengubah cadangan asli, dan tidak diperlukan dalam proses pemulihan basis data. File hasil konversi tidak disertakan dalam paket proyek.

## 7. Verifikasi Hasil Implementasi

Buka MongoDB Shell:

```powershell
mongosh "mongodb://localhost:27017/db_camping"
```

Jalankan perintah berikut di dalam mongosh untuk memeriksa koleksi dan jumlah dokumen:

```javascript
show collections
for (const nama of ["cabang", "anggota", "peralatan", "penyewaan", "ulasan"]) {
    print(nama + ": " + db.getCollection(nama).countDocuments({}));
}
```

Berdasarkan hasil implementasi, jumlah dokumen pada setiap koleksi adalah sebagai berikut.

| Koleksi | Data Awal | Data Sintetis | Jumlah Akhir |
| --- | ---: | ---: | ---: |
| cabang | 2 | 28 | 30 |
| anggota | 6 | 294 | 300 |
| peralatan | 6 | 74 | 80 |
| penyewaan | 8 | 4.992 | 5.000 |
| ulasan | 12 | 8.590 | 8.602 |
| **Total** | **34** | **13.978** | **14.012** |

### 7.1 Pemeriksaan Validator

Schema validation diterapkan pada koleksi `peralatan`, `penyewaan`, dan `ulasan` dengan konfigurasi `validationLevel: "strict"` dan `validationAction: "error"`.

```javascript
db.getCollectionInfos({ name: "peralatan" })
db.getCollectionInfos({ name: "penyewaan" })
db.getCollectionInfos({ name: "ulasan" })
```

### 7.2 Pemeriksaan Indeks

```javascript
db.penyewaan.getIndexes()
db.ulasan.getIndexes()
```

Indeks yang diterapkan dalam proyek ini meliputi `idx_esr_cabang_tgl_biaya`, `uq_noTransaksi`, `idx_items_noPeralatan`, dan `idx_ulasan_noPeralatan`.

Dokumentasi hasil eksekusi skrip, pengujian, dan verifikasi tersedia pada direktori `bukti/` sesuai kelengkapan paket proyek.

## 8. Dokumentasi Referensi

- [MongoDB Shell – Write Scripts](https://www.mongodb.com/docs/mongodb-shell/write-scripts/)
- [MongoDB Database Tools – mongodump](https://www.mongodb.com/docs/database-tools/mongodump/)
- [MongoDB Database Tools – mongorestore](https://www.mongodb.com/docs/database-tools/mongorestore/)
- [MongoDB Database Tools – bsondump](https://www.mongodb.com/docs/database-tools/bsondump/)
