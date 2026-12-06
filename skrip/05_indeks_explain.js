// ==================================================
// INDEKS DAN PENGUJIAN PERFORMA (EXPLAIN)
// ==================================================

(() => {
    const d = db.getSiblingDB("db_camping");

    // 1. Pemeriksaan kesiapan data (wajib >= 1.000 dokumen di penyewaan)
    const jumlahSewa = d.penyewaan.countDocuments({});
    if (jumlahSewa < 1000) {
        throw new Error(
            "Data penyewaan hanya " + jumlahSewa + " dokumen (minimal 1.000). " +
            "Jalankan 01_schema.js dan 02_seed.js terlebih dahulu."
        );
    }

    // 2. Fungsi bantu mengukur performa (mengambil median dari 3 kali eksekusi)
    function ukurPerforma(namaSkenario, queryFn) {
        const daftarWaktu = [];
        let statTerakhir;

        for (let i = 0; i < 3; i++) {
            statTerakhir = queryFn().explain("executionStats");
            daftarWaktu.push(statTerakhir.executionStats.executionTimeMillis);
        }

        // Urutkan waktu dari tercepat ke terlama, ambil nilai tengah (indeks ke-1)
        daftarWaktu.sort((a, b) => a - b);

        // Deteksi tahap eksekusi utama (COLLSCAN atau IXSCAN)
        const winningPlan = JSON.stringify(statTerakhir.queryPlanner.winningPlan);
        const tahap = winningPlan.includes("IXSCAN") ? "IXSCAN" : "COLLSCAN";

        print("=== " + namaSkenario + " ===");
        printjson({
            tahap: tahap,
            nReturned: statTerakhir.executionStats.nReturned,
            totalDocsExamined: statTerakhir.executionStats.totalDocsExamined,
            waktuTigaKaliMs: daftarWaktu,
            waktuTengahMs: daftarWaktu[1]
        });
        print("");
    }

    // 3. Hapus indeks lama agar skrip dapat dijalankan berulang dari nol
    ["idx_esr_cabang_tgl_biaya", "uq_noTransaksi", "idx_items_noPeralatan"].forEach(namaIdx => {
        try { d.penyewaan.dropIndex(namaIdx); } catch (e) {}
    });
    try { d.ulasan.dropIndex("idx_ulasan_noPeralatan"); } catch (e) {}

    print("========================================");
    print("PENGUJIAN INDEKS & EXPLAIN - db_camping");
    print("Jumlah dokumen penyewaan: " + jumlahSewa);
    print("========================================\n");

    // --------------------------------------------------
    // QUERY 1 (Q1): Indeks Majemuk dengan Aturan ESR
    // Equality (kodeCabang) -> Sort (tanggalMulai) -> Range (totalBiaya)
    // --------------------------------------------------
    const Q1 = () => d.penyewaan.find({
        kodeCabang: "CB-02",
        totalBiaya: { $gte: 100000 }
    }).sort({ tanggalMulai: -1 });

    ukurPerforma("Q1 - SEBELUM Indeks ESR", Q1);

    d.penyewaan.createIndex(
        { kodeCabang: 1, tanggalMulai: -1, totalBiaya: 1 },
        { name: "idx_esr_cabang_tgl_biaya" }
    );

    ukurPerforma("Q1 - SESUDAH Indeks ESR", Q1);

    // --------------------------------------------------
    // QUERY 2 (Q2): Indeks Unik (Unique Index)
    // Pencarian spesifik berdasarkan nomor transaksi
    // --------------------------------------------------
    const Q2 = () => d.penyewaan.find({ noTransaksi: "TR-3500" });

    ukurPerforma("Q2 - SEBELUM Indeks Unik", Q2);

    d.penyewaan.createIndex(
        { noTransaksi: 1 },
        { unique: true, name: "uq_noTransaksi" }
    );

    ukurPerforma("Q2 - SESUDAH Indeks Unik", Q2);

    // --------------------------------------------------
    // QUERY 3 (Q3): Indeks Multikey (Array)
    // Pencarian transaksi berdasarkan kode alat di dalam array items
    // --------------------------------------------------
    const Q3 = () => d.penyewaan.find({ "items.noPeralatan": "ALT-12" });

    ukurPerforma("Q3 - SEBELUM Indeks Multikey", Q3);

    d.penyewaan.createIndex(
        { "items.noPeralatan": 1 },
        { name: "idx_items_noPeralatan" }
    );

    ukurPerforma("Q3 - SESUDAH Indeks Multikey", Q3);

    // --------------------------------------------------
    // INDEKS KE-4: Indeks Tunggal pada Koleksi Ulasan
    // Mendukung pencarian ulasan per alat & proses $lookup
    // --------------------------------------------------
    d.ulasan.createIndex(
        { noPeralatan: 1 },
        { name: "idx_ulasan_noPeralatan" }
    );

    // 4. Cetak daftar seluruh indeks yang aktif sebagai bukti akhir
    print("=== DAFTAR INDEKS AKTIF PADA KOLEKSI PENYEWAAN ===");
    printjson(d.penyewaan.getIndexes());

    print("\n=== DAFTAR INDEKS AKTIF PADA KOLEKSI ULASAN ===");
    printjson(d.ulasan.getIndexes());
})();