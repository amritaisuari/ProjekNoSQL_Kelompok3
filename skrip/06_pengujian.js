(() => {
    const d = db.getSiblingDB("db_camping");

    let lulus = 0;
    let total = 0;

    function cetakHasil(id, jenis, nama, harapan, aktual, lolos) {
        total++;
        if (lolos) lulus++;
        const label = lolos ? "[LULUS]" : "[GAGAL]";
        print(
            label + " " + id + " (" + jenis + ") " + nama +
            " | harapan: " + harapan +
            " | aktual: " + aktual
        );
    }

    function ujiPositif(id, nama, harapan, fn) {
        try {
            const res = fn();
            cetakHasil(id, "positif", nama, harapan, String(res.aktual), Boolean(res.ok));
        } catch (e) {
            cetakHasil(id, "positif", nama, harapan, "error: " + e.message, false);
        }
    }

    function ujiNegatif(id, nama, harapan, fn) {
        try {
            fn();
            cetakHasil(id, "negatif", nama, harapan, "tidak ditolak", false);
        } catch (e) {
            const kode = e.code ? "code " + e.code : (e.codeName || "error");
            const ditolak = e.code === 121 || e.code === 11000;
            cetakHasil(id, "negatif", nama, harapan, "ditolak (" + kode + ")", ditolak);
        }
    }

    d.peralatan.deleteMany({ noPeralatan: { $in: ["ALT-UJI-06-1", "ALT-UJI-06-2"] } });
    d.penyewaan.deleteMany({ noTransaksi: { $in: ["TR-UJI-06-1", "TR-UJI-06-2"] } });

    const tr001 = d.penyewaan.findOne({ noTransaksi: "TR-001" });
    if (!tr001 || !Array.isArray(tr001.items) || tr001.items.length < 2) {
        throw new Error("Data acuan TR-001 tidak lengkap. Jalankan 02_seed.js terlebih dahulu.");
    }

    print("database: " + d.getName() );

    // 11 KASUS UJI POSITIF (P01 - P11)
    ujiPositif(
        "P01",
        "Jumlah dokumen penyewaan >= 1000",
        "penyewaan >= 1000",
        () => {
            const jml = d.penyewaan.countDocuments({});
            return { ok: jml >= 1000, aktual: "penyewaan=" + jml };
        }
    );

    ujiPositif(
        "P02",
        "Jumlah dokumen 4 koleksi pendukung >= 30",
        "cabang, anggota, peralatan, ulasan masing-masing >= 30",
        () => {
            const jml = {
                cabang: d.cabang.countDocuments({}),
                anggota: d.anggota.countDocuments({}),
                peralatan: d.peralatan.countDocuments({}),
                ulasan: d.ulasan.countDocuments({})
            };
            const ok = Object.values(jml).every(n => n >= 30);
            return { ok, aktual: JSON.stringify(jml) };
        }
    );

    ujiPositif(
        "P03",
        "Insert dokumen peralatan valid diterima validator",
        "acknowledged=true, dokumen tersimpan",
        () => {
            const r = d.peralatan.insertOne({
                noPeralatan: "ALT-UJI-06-1",
                kategori: "Tenda",
                merk: "Best",
                hargaSewa: 55000,
                biayaDenda: 15000,
                stok: 4,
                status: "Tersedia",
                kodeCabang: "CB-01",
                spesifikasi: { tipe: "Dome", kapasitas: 4 }
            });
            const doc = d.peralatan.findOne({ noPeralatan: "ALT-UJI-06-1" });
            return { ok: Boolean(r.acknowledged && doc), aktual: "inserted=" + Boolean(doc) + ", stok=" + doc.stok };
        }
    );

    ujiPositif(
        "P04",
        "Read dengan operator perbandingan ($lte)",
        "semua hasil memiliki stok <= 5",
        () => {
            const docs = d.peralatan.find({ stok: { $lte: 5 } }).toArray();
            const ok = docs.length > 0 && docs.every(x => x.stok <= 5);
            return { ok, aktual: docs.length + " dokumen (stok<=5)" };
        }
    );

    ujiPositif(
        "P05",
        "Read dengan dot notation pada alamat cabang",
        "semua hasil memiliki alamat.kota = 'Denpasar'",
        () => {
            const docs = d.cabang.find({ "alamat.kota": "Denpasar" }).toArray();
            const ok = docs.length > 0 && docs.every(x => x.alamat && x.alamat.kota === "Denpasar");
            return { ok, aktual: docs.length + " cabang Denpasar" };
        }
    );

    ujiPositif(
        "P06",
        "Update $inc mengurangi stok peralatan tepat 1",
        "stok turun dari 4 menjadi 3",
        () => {
            const r = d.peralatan.updateOne({ noPeralatan: "ALT-UJI-06-1" }, { $inc: { stok: -1 } });
            const doc = d.peralatan.findOne({ noPeralatan: "ALT-UJI-06-1" });
            return { ok: r.modifiedCount === 1 && doc.stok === 3, aktual: "stok=" + doc.stok };
        }
    );

    ujiPositif(
        "P07",
        "Update $push menambah panjang array items",
        "items bertambah dari 1 menjadi 2",
        () => {
            d.penyewaan.insertOne({
                noTransaksi: "TR-UJI-06-1",
                tanggalMulai: tr001.tanggalMulai,
                tanggalPengembalian: tr001.tanggalPengembalian,
                durasiSewa: tr001.durasiSewa,
                totalBiaya: tr001.items[0].subtotal,
                totalDenda: 0,
                noAnggota: tr001.noAnggota,
                noStaf: tr001.noStaf,
                namaStaf: tr001.namaStaf,
                kodeCabang: tr001.kodeCabang,
                items: [tr001.items[0]]
            });
            const r = d.penyewaan.updateOne(
                { noTransaksi: "TR-UJI-06-1" },
                { $push: { items: tr001.items[1] }, $inc: { totalBiaya: tr001.items[1].subtotal } }
            );
            const doc = d.penyewaan.findOne({ noTransaksi: "TR-UJI-06-1" });
            return { ok: r.modifiedCount === 1 && doc.items.length === 2, aktual: "len(items)=" + doc.items.length };
        }
    );

    ujiPositif(
        "P08",
        "Upsert membuat dokumen baru jika belum ada",
        "upsertedCount=1, dokumen baru tersimpan",
        () => {
            const r = d.peralatan.updateOne(
                { noPeralatan: "ALT-UJI-06-2" },
                {
                    $set: {
                        noPeralatan: "ALT-UJI-06-2",
                        kategori: "Kompor",
                        merk: "Moyoko",
                        hargaSewa: 20000,
                        biayaDenda: 5000,
                        stok: 2,
                        status: "Tersedia",
                        kodeCabang: "CB-01",
                        spesifikasi: { tipe: "1 Burner" }
                    }
                },
                { upsert: true }
            );
            const doc = d.peralatan.findOne({ noPeralatan: "ALT-UJI-06-2" });
            return { ok: r.upsertedCount === 1 && Boolean(doc), aktual: "upsertedCount=" + r.upsertedCount };
        }
    );

    ujiPositif(
        "P09",
        "deleteMany menghapus dokumen uji peralatan",
        "deletedCount=2, sisa dokumen uji=0",
        () => {
            const r = d.peralatan.deleteMany({ noPeralatan: { $in: ["ALT-UJI-06-1", "ALT-UJI-06-2"] } });
            const sisa = d.peralatan.countDocuments({ noPeralatan: { $in: ["ALT-UJI-06-1", "ALT-UJI-06-2"] } });
            return { ok: r.deletedCount === 2 && sisa === 0, aktual: "deletedCount=" + r.deletedCount + ", sisa=" + sisa };
        }
    );

    ujiPositif(
        "P10",
        "Konsistensi total pendapatan aggregation dengan totalBiaya",
        "pendapatan per cabang = total seluruh totalBiaya",
        () => {
            const totalSemua = d.penyewaan.aggregate([
                { $group: { _id: null, total: { $sum: "$totalBiaya" } } }
            ]).toArray()[0].total;
            const totalCabang = d.penyewaan.aggregate([
                { $group: { _id: "$kodeCabang", pendapatan: { $sum: "$totalBiaya" } } }
            ]).toArray().reduce((s, x) => s + x.pendapatan, 0);
            return { ok: totalSemua === totalCabang, aktual: "cabang=" + totalCabang + ", total=" + totalSemua };
        }
    );

    ujiPositif(
        "P11",
        "Q2 memakai IXSCAN dan nota TR-001 memuat 2 item",
        "IXSCAN aktif, items(TR-001)=2",
        () => {
            const exp = d.penyewaan.find({ noTransaksi: "TR-3500" }).explain("executionStats");
            const isIxscan = JSON.stringify(exp.queryPlanner.winningPlan).includes("IXSCAN");
            const jmlItem = tr001.items.length;
            return { ok: isIxscan && jmlItem === 2, aktual: "IXSCAN=" + isIxscan + ", items(TR-001)=" + jmlItem };
        }
    );

    // 4 KASUS UJI NEGATIF (N01 - N04)
    ujiNegatif(
        "N01",
        "Ulasan bintang 6 ditolak validator",
        "ditolak (code 121)",
        () => {
            d.ulasan.insertOne({
                noTransaksi: "TR-001",
                noPeralatan: "ALT-1",
                noAnggota: "MBR-01",
                bintang: 6,
                komentar: "Uji bintang 6"
            });
        }
    );

    ujiNegatif(
        "N02",
        "Peralatan tanpa kategori ditolak validator",
        "ditolak (code 121)",
        () => {
            d.peralatan.insertOne({
                noPeralatan: "ALT-NEG-02",
                hargaSewa: 25000,
                stok: 3
            });
        }
    );

    ujiNegatif(
        "N03",
        "Penyewaan dengan totalBiaya negatif ditolak validator",
        "ditolak (code 121)",
        () => {
            d.penyewaan.insertOne({
                noTransaksi: "TR-NEG-03",
                tanggalMulai: new Date("2026-08-01T00:00:00Z"),
                noAnggota: "MBR-01",
                kodeCabang: "CB-01",
                items: [],
                totalBiaya: -5000
            });
        }
    );

    ujiNegatif(
        "N04",
        "noTransaksi duplikat ('TR-001') ditolak indeks unik",
        "ditolak (code 11000)",
        () => {
            d.penyewaan.insertOne({
                noTransaksi: "TR-001",
                tanggalMulai: new Date("2026-08-01T00:00:00Z"),
                noAnggota: "MBR-01",
                kodeCabang: "CB-01",
                items: [tr001.items[0]],
                totalBiaya: tr001.items[0].subtotal
            });
        }
    );

    d.penyewaan.deleteMany({ noTransaksi: { $in: ["TR-UJI-06-1", "TR-UJI-06-2"] } });

    print("\nRINGKASAN: " + lulus + "/" + total + " kasus LULUS (11 positif, 4 negatif)");
    if (lulus !== total) {
        throw new Error("Ada kasus uji yang tidak lulus (" + lulus + "/" + total + ").");
    }
})();