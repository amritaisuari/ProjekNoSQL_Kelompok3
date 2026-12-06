// ==================================================
// FINAL PROJECT BASIS DATA LANJUT
// Kelompok 3 - Sistem Penyewaan Peralatan Camping
// 04_aggregation.js
// Analisis Data dengan Aggregation Pipeline
// ==================================================

(() => {
    const d = db.getSiblingDB("db_camping");

    // ==================================================
    // FILTER VALIDITAS DATA
    // Setiap pipeline diawali tahap $match dengan filter
    // di bawah ini. Filter yang sama juga dipakai pada
    // tahap verifikasi agar hasilnya dapat dicocokkan.
    // ==================================================

    // Hanya penyewaan dengan total biaya positif
    const FILTER_BERBAYAR = { totalBiaya: { $gt: 0 } };
    // Hanya penyewaan dengan durasi minimal 1 hari
    const FILTER_DURASI_VALID = { durasiSewa: { $gte: 1 } };
    // Hanya ulasan dengan nilai bintang 1 sampai 5
    const FILTER_BINTANG_VALID = { bintang: { $gte: 1, $lte: 5 } };
    // Hanya peralatan dengan stok tidak negatif
    const FILTER_STOK_VALID = { stok: { $gte: 0 } };

    function judul(teks) {
        print("\n========================================");
        print(teks);
        print("========================================");
    }

    function pastikan(kondisi, pesan) {
        if (!kondisi) {
            throw new Error(pesan);
        }
    }

    // Menjumlahkan satu field dari hasil aggregation
    function jumlahkan(hasil, field) {
        return hasil.reduce((total, x) => total + x[field], 0);
    }

    let lulus = 0;

    function cek(keterangan, kondisi) {
        pastikan(kondisi, "Verifikasi gagal: " + keterangan);
        lulus++;
        print("LULUS: " + keterangan);
    }

    // ==================================================
    // PEMERIKSAAN DATA SEBELUM ANALISIS
    // ==================================================

    const jumlahPenyewaan = d.penyewaan.countDocuments({});
    const jumlahPeralatan = d.peralatan.countDocuments({});
    const jumlahUlasan = d.ulasan.countDocuments({});

    pastikan(
        jumlahPenyewaan > 0 && jumlahPeralatan > 0 && jumlahUlasan > 0,
        "Data belum tersedia. Jalankan 02_seed.js terlebih dahulu."
    );

    const totalPendapatanBerbayar = d.penyewaan.aggregate([
        { $match: FILTER_BERBAYAR },
        {
            $group: {
                _id: null,
                total: { $sum: "$totalBiaya" }
            }
        }
    ]).toArray()[0]?.total ?? 0;

    print("========================================");
    print("AGGREGATION PIPELINE - db_camping");
    print("========================================");
    print("Jumlah penyewaan : " + jumlahPenyewaan);
    print("Jumlah peralatan : " + jumlahPeralatan);
    print("Jumlah ulasan    : " + jumlahUlasan);
    print("Total pendapatan (penyewaan berbayar): " + totalPendapatanBerbayar);

    // ==================================================
    // 1. PENDAPATAN PER CABANG
    // Mengelompokkan penyewaan per cabang, lalu
    // mengambil nama kota dari collection cabang
    // ==================================================

    judul("1. PENDAPATAN PER CABANG");

    const pendapatanCabang = d.penyewaan.aggregate([
        { $match: FILTER_BERBAYAR },
        {
            $group: {
                _id: "$kodeCabang",
                jumlahTransaksi: { $sum: 1 },
                totalPendapatan: { $sum: "$totalBiaya" },
                totalDenda: { $sum: "$totalDenda" }
            }
        },
        {
            $lookup: {
                from: "cabang",
                localField: "_id",
                foreignField: "kodeCabang",
                as: "cabang"
            }
        },
        { $unwind: "$cabang" },
        {
            $project: {
                _id: 0,
                kodeCabang: "$_id",
                kota: "$cabang.alamat.kota",
                jumlahTransaksi: 1,
                totalPendapatan: 1,
                totalDenda: 1
            }
        },
        { $sort: { totalPendapatan: -1, kodeCabang: 1 } }
    ]).toArray();

    print("Jumlah cabang dengan transaksi: " + pendapatanCabang.length);
    print("Menampilkan 5 cabang teratas:");
    printjson(pendapatanCabang.slice(0, 5));

    // ==================================================
    // 2. PENDAPATAN BULANAN
    // Mengelompokkan penyewaan berdasarkan bulan mulai
    // ==================================================

    judul("2. PENDAPATAN BULANAN");

    const pendapatanBulanan = d.penyewaan.aggregate([
        { $match: FILTER_BERBAYAR },
        {
            $group: {
                _id: {
                    $dateToString: { format: "%Y-%m", date: "$tanggalMulai" }
                },
                jumlahTransaksi: { $sum: 1 },
                totalPendapatan: { $sum: "$totalBiaya" }
            }
        },
        { $sort: { _id: 1 } },
        {
            $project: {
                _id: 0,
                bulan: "$_id",
                jumlahTransaksi: 1,
                totalPendapatan: 1
            }
        }
    ]).toArray();

    printjson(pendapatanBulanan);

    // ==================================================
    // 3. PERALATAN PALING SERING DISEWA
    // Membuka array items, lalu menghitung per peralatan
    // ==================================================

    judul("3. PERALATAN PALING SERING DISEWA (TOP 5)");

    const peralatanTerlaris = d.penyewaan.aggregate([
        { $match: FILTER_DURASI_VALID },
        { $unwind: "$items" },
        {
            $group: {
                _id: "$items.noPeralatan",
                kategori: { $first: "$items.kategori" },
                merk: { $first: "$items.merk" },
                jumlahDisewa: { $sum: 1 },
                totalPendapatan: { $sum: "$items.subtotal" }
            }
        },
        { $sort: { jumlahDisewa: -1, totalPendapatan: -1, _id: 1 } },
        { $limit: 5 },
        {
            $project: {
                _id: 0,
                noPeralatan: "$_id",
                kategori: 1,
                merk: 1,
                jumlahDisewa: 1,
                totalPendapatan: 1
            }
        }
    ]).toArray();

    printjson(peralatanTerlaris);

    // ==================================================
    // 4. RATA-RATA ULASAN PER KATEGORI
    // Menghubungkan ulasan dengan peralatan untuk
    // mendapatkan kategorinya
    // ==================================================

    judul("4. RATA-RATA ULASAN PER KATEGORI");

    const ratingKategori = d.ulasan.aggregate([
        { $match: FILTER_BINTANG_VALID },
        {
            $lookup: {
                from: "peralatan",
                localField: "noPeralatan",
                foreignField: "noPeralatan",
                as: "alat"
            }
        },
        { $unwind: "$alat" },
        {
            $group: {
                _id: "$alat.kategori",
                jumlahUlasan: { $sum: 1 },
                rataRataBintang: { $avg: "$bintang" }
            }
        },
        { $sort: { rataRataBintang: -1, _id: 1 } },
        {
            $project: {
                _id: 0,
                kategori: "$_id",
                jumlahUlasan: 1,
                rataRataBintang: { $round: ["$rataRataBintang", 2] }
            }
        }
    ]).toArray();

    printjson(ratingKategori);

    // ==================================================
    // 5. ANGGOTA PALING AKTIF
    // Menghitung jumlah sewa per anggota, lalu
    // mengambil nama dari collection anggota
    // ==================================================

    judul("5. ANGGOTA PALING AKTIF (TOP 5)");

    const anggotaAktif = d.penyewaan.aggregate([
        { $match: FILTER_BERBAYAR },
        {
            $group: {
                _id: "$noAnggota",
                jumlahSewa: { $sum: 1 },
                totalBelanja: { $sum: "$totalBiaya" }
            }
        },
        { $sort: { jumlahSewa: -1, totalBelanja: -1, _id: 1 } },
        { $limit: 5 },
        {
            $lookup: {
                from: "anggota",
                localField: "_id",
                foreignField: "noAnggota",
                as: "anggota"
            }
        },
        { $unwind: "$anggota" },
        {
            $project: {
                _id: 0,
                noAnggota: "$_id",
                namaLengkap: "$anggota.namaLengkap",
                jumlahSewa: 1,
                totalBelanja: 1
            }
        }
    ]).toArray();

    printjson(anggotaAktif);

    // ==================================================
    // 6. RINGKASAN STOK PER CABANG
    // Menggunakan $cond untuk menghitung peralatan
    // yang statusnya Habis
    // ==================================================

    judul("6. RINGKASAN STOK PER CABANG");

    const stokCabang = d.peralatan.aggregate([
        { $match: FILTER_STOK_VALID },
        {
            $group: {
                _id: "$kodeCabang",
                jumlahAlat: { $sum: 1 },
                totalStok: { $sum: "$stok" },
                jumlahHabis: {
                    $sum: { $cond: [{ $eq: ["$status", "Habis"] }, 1, 0] }
                }
            }
        },
        { $sort: { _id: 1 } },
        {
            $project: {
                _id: 0,
                kodeCabang: "$_id",
                jumlahAlat: 1,
                totalStok: 1,
                jumlahHabis: 1
            }
        }
    ]).toArray();

    print("Menampilkan 5 cabang pertama:");
    printjson(stokCabang.slice(0, 5));

    // ==================================================
    // 7. DISTRIBUSI DURASI SEWA
    // Mengelompokkan durasi sewa ke dalam rentang
    // menggunakan $bucket
    // ==================================================

    judul("7. DISTRIBUSI DURASI SEWA");

    const distribusiDurasi = d.penyewaan.aggregate([
        { $match: FILTER_DURASI_VALID },
        {
            $bucket: {
                groupBy: "$durasiSewa",
                boundaries: [1, 2, 3, 4, 5],
                default: "Lainnya",
                output: {
                    jumlahTransaksi: { $sum: 1 },
                    rataRataBiaya: { $avg: "$totalBiaya" }
                }
            }
        },
        {
            $project: {
                _id: 0,
                durasiHari: "$_id",
                jumlahTransaksi: 1,
                rataRataBiaya: { $round: ["$rataRataBiaya", 0] }
            }
        }
    ]).toArray();

    printjson(distribusiDurasi);

    // ==================================================
    // VERIFIKASI HASIL AGREGASI
    // ==================================================

    judul("VERIFIKASI HASIL AGREGASI");

    const jumlahBerbayar = d.penyewaan.countDocuments(FILTER_BERBAYAR);

    cek(
        "Jumlah transaksi per cabang sama dengan jumlah penyewaan berbayar",
        jumlahkan(pendapatanCabang, "jumlahTransaksi") === jumlahBerbayar
    );
    cek(
        "Total pendapatan per cabang sama dengan total keseluruhan",
        jumlahkan(pendapatanCabang, "totalPendapatan") === totalPendapatanBerbayar
    );
    cek(
        "Jumlah transaksi per bulan sama dengan jumlah penyewaan berbayar",
        jumlahkan(pendapatanBulanan, "jumlahTransaksi") === jumlahBerbayar
    );
    cek(
        "Total pendapatan per bulan sama dengan total keseluruhan",
        jumlahkan(pendapatanBulanan, "totalPendapatan") === totalPendapatanBerbayar
    );
    cek(
        "Peralatan terlaris terurut dan maksimal 5 data",
        peralatanTerlaris.length > 0 &&
        peralatanTerlaris.length <= 5 &&
        peralatanTerlaris.every(
            (x, i, arr) => i === 0 || arr[i - 1].jumlahDisewa >= x.jumlahDisewa
        )
    );
    cek(
        "Jumlah ulasan per kategori sama dengan jumlah ulasan valid",
        jumlahkan(ratingKategori, "jumlahUlasan") === d.ulasan.countDocuments(FILTER_BINTANG_VALID)
    );
    cek(
        "Rata-rata bintang berada pada rentang 1 sampai 5",
        ratingKategori.every(x => x.rataRataBintang >= 1 && x.rataRataBintang <= 5)
    );
    cek(
        "Data anggota aktif lengkap dan maksimal 5 data",
        anggotaAktif.length > 0 &&
        anggotaAktif.length <= 5 &&
        anggotaAktif.every(x => typeof x.namaLengkap === "string")
    );
    cek(
        "Jumlah alat per cabang sama dengan jumlah peralatan dengan stok valid",
        jumlahkan(stokCabang, "jumlahAlat") === d.peralatan.countDocuments(FILTER_STOK_VALID)
    );
    cek(
        "Jumlah transaksi per durasi sama dengan jumlah penyewaan dengan durasi valid",
        jumlahkan(distribusiDurasi, "jumlahTransaksi") === d.penyewaan.countDocuments(FILTER_DURASI_VALID)
    );

    print("\n========================================");
    print("Verifikasi selesai: " + lulus + " pemeriksaan lulus.");
    print("Seluruh pipeline agregasi selesai.");
    print("========================================");
})();
