// ==================================================
// PEMBUATAN DATABASE DAN COLLECTION
// ==================================================

(() => {
    const d = db.getSiblingDB(process.env.CAMPING_DB || "db_camping");

    // Konfigurasi schema validation
    const aturan = {
        peralatan: {
            bsonType: "object",
            required: ["noPeralatan", "kategori", "hargaSewa", "stok"],
            properties: {
                kategori: { bsonType: "string" },
                hargaSewa: { bsonType: "number", minimum: 0 },
                stok: { bsonType: "number", minimum: 0 }
            }
        },
        penyewaan: {
            bsonType: "object",
            required: ["noTransaksi", "tanggalMulai", "noAnggota", "kodeCabang", "items", "totalBiaya"],
            properties: {
                tanggalMulai: { bsonType: "date" },
                items: { bsonType: "array" },
                totalBiaya: { bsonType: "number", minimum: 0 }
            }
        },
        ulasan: {
            bsonType: "object",
            required: ["noTransaksi", "noPeralatan", "bintang"],
            properties: {
                bintang: { bsonType: "number", minimum: 1, maximum: 5 }
            }
        }
    };

    const namaKoleksi = ["cabang", "anggota", "peralatan", "penyewaan", "ulasan"];
    const tersedia = d.getCollectionNames();

    print("========================================");
    print("PEMBUATAN DATABASE DAN COLLECTION");
    print("========================================");
    print("Database: " + d.getName());

    // Pembuatan collection atau pembaruan validator tanpa penghapusan data
    for (const nama of namaKoleksi) {
        const opsi = aturan[nama] ? {
            validator: { $jsonSchema: aturan[nama] },
            validationLevel: "strict",
            validationAction: "error"
        } : {};

        if (!tersedia.includes(nama)) {
            const hasil = d.createCollection(nama, opsi);
            if (hasil.ok !== 1) throw new Error("Gagal membuat collection: " + nama);
            print(nama + ": dibuat.");
        } else if (aturan[nama]) {
            const hasil = d.runCommand({ collMod: nama, ...opsi });
            if (hasil.ok !== 1) throw new Error("Gagal memperbarui validator: " + nama);
            print(nama + ": validator diperbarui.");
        } else {
            print(nama + ": sudah tersedia.");
        }
    }
    print("Collection proyek:");
    printjson(d.getCollectionNames().filter(nama => namaKoleksi.includes(nama)).sort());

    // ==================================================
    // PENGUJIAN DATA TIDAK VALID
    // ==================================================

    print("\n========================================");
    print("PENGUJIAN DATA TIDAK VALID");
    print("========================================");

    let berhasil = 0;

    // Pengujian penolakan validator berdasarkan kode galat 121
    function coba(nama, dokumen, keterangan) {
        const id = new ObjectId();
        try {
            d[nama].insertOne({ _id: id, ...dokumen });
        } catch (e) {
            if (e.code !== 121) throw e;
            berhasil++;
            print("DITOLAK (DocumentValidationFailure): " + keterangan);
            return;
        }
        // Pembersihan dokumen uji jika validator gagal menolak data
        d[nama].deleteOne({ _id: id });
        print("TIDAK DITOLAK: " + keterangan);
    }

    const kodeUji = "UJI-" + new ObjectId().toHexString();

    coba("ulasan", {
        noTransaksi: "TR-" + kodeUji,
        noPeralatan: "ALT-" + kodeUji,
        noAnggota: "MBR-01",
        bintang: 6
    }, "Ulasan bintang 6");

    coba("peralatan", {
        noPeralatan: "ALT-" + kodeUji + "-1",
        hargaSewa: 1000,
        stok: 1
    }, "Peralatan tanpa kategori");

    coba("peralatan", {
        noPeralatan: "ALT-" + kodeUji + "-2",
        kategori: "Tenda",
        hargaSewa: 1000,
        stok: "banyak"
    }, "Stok bertipe teks");

    coba("penyewaan", {
        noTransaksi: "TR-" + kodeUji,
        tanggalMulai: new Date("2026-08-01T00:00:00Z"),
        noAnggota: "MBR-01",
        kodeCabang: "CB-01",
        items: [],
        totalBiaya: -5000
    }, "Total biaya negatif");

    print("\n========================================");
    print("HASIL PENGUJIAN");
    print("========================================");
    print("Berhasil ditolak: " + berhasil + "/4");
    if (berhasil !== 4) throw new Error("Pengujian validator tidak lulus.");
    print("Pembuatan schema selesai.");
})();
