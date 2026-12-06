(() => {
    const d = db.getSiblingDB("db_camping");

    const kodeUji = ["ALT-UJI1", "ALT-UJI2", "ALT-UJI3"];

    const jumlahAwal = {
        peralatan: d.peralatan.countDocuments({}),
        penyewaan: d.penyewaan.countDocuments({})
    };

    // Pemeriksaan dokumen pengujian
    if (
        d.peralatan.countDocuments({
            noPeralatan: { $in: kodeUji }
        }) > 0 ||
        d.penyewaan.countDocuments({
            noTransaksi: "TR-UJI1"
        }) > 0
    ) {
        throw new Error("Dokumen pengujian sudah tersedia.");
    }

    const contoh = d.penyewaan.findOne({
        noTransaksi: "TR-001"
    });

    if (!contoh || contoh.items.length < 2) {
        throw new Error("Data transaksi acuan tidak tersedia.");
    }

    function judul(teks) {
        print("\n========================================");
        print(teks);
        print("========================================");
    }

    function tampilkan(koleksi, filter) {
        print("Jumlah dokumen: " + koleksi.countDocuments(filter));
        printjson(koleksi.find(filter).limit(5).toArray());
    }

    // ==================================================
    // CREATE
    // ==================================================

    judul("1. CREATE - insertOne");

    printjson(d.penyewaan.insertOne({
        noTransaksi: "TR-UJI1",
        tanggalMulai: contoh.tanggalMulai,
        tanggalPengembalian: contoh.tanggalPengembalian,
        durasiSewa: contoh.durasiSewa,
        totalBiaya: contoh.items[0].subtotal,
        totalDenda: 0,
        noAnggota: contoh.noAnggota,
        noStaf: contoh.noStaf,
        namaStaf: contoh.namaStaf,
        kodeCabang: contoh.kodeCabang,
        items: [contoh.items[0]]
    }));

    judul("2. CREATE - insertMany");

    printjson(d.peralatan.insertMany([
        {
            noPeralatan: "ALT-UJI1",
            kategori: "Kompor",
            merk: "Moyoko",
            hargaSewa: 25000,
            biayaDenda: 5000,
            stok: 3,
            status: "Tersedia",
            kodeCabang: "CB-01",
            spesifikasi: {
                tipe: "2 Burner"
            }
        },
        {
            noPeralatan: "ALT-UJI2",
            kategori: "Tenda",
            merk: "Best",
            hargaSewa: 60000,
            biayaDenda: 15000,
            stok: 1,
            status: "Tersedia",
            kodeCabang: "CB-02",
            spesifikasi: {
                tipe: "Dome",
                kapasitas: 4
            }
        }
    ]));

    judul("3. CREATE - Upsert");

    printjson(d.peralatan.updateOne(
        { noPeralatan: "ALT-UJI3" },
        {
            $set: {
                kategori: "Sleeping Bag",
                merk: "Nyenyak",
                hargaSewa: 15000,
                biayaDenda: 5000,
                stok: 0,
                status: "Habis",
                kodeCabang: "CB-01",
                spesifikasi: {
                    tipe: "Single"
                }
            }
        },
        { upsert: true }
    ));

    // ==================================================
    // READ
    // ==================================================

    judul("4. READ - Operator Perbandingan");

    tampilkan(d.peralatan, {
        stok: { $lte: 5 }
    });

    judul("5. READ - Operator Logika");

    tampilkan(d.peralatan, {
        $or: [
            { stok: 0 },
            {
                kategori: "Tenda",
                hargaSewa: { $gt: 60000 }
            }
        ]
    });

    judul("6. READ - Query Array");

    tampilkan(d.penyewaan, {
        items: {
            $elemMatch: {
                kategori: "Tenda",
                hargaSewa: { $gte: 50000 }
            }
        }
    });

    judul("7. READ - Regular Expression");

    tampilkan(d.anggota, {
        alamat: {
            $regex: "Melati",
            $options: "i"
        }
    });

    judul("8. READ - Dot Notation");

    tampilkan(d.cabang, {
        "alamat.kota": "Denpasar"
    });

    judul("9. READ - Projection, Sort, dan Limit");

    printjson(
        d.peralatan.find(
            {},
            {
                _id: 0,
                noPeralatan: 1,
                kategori: 1,
                hargaSewa: 1
            }
        )
        .sort({ hargaSewa: -1, noPeralatan: 1 })
        .limit(5)
        .toArray()
    );

    // ==================================================
    // UPDATE
    // ==================================================

    judul("10. UPDATE - Operator $set");

    const filterSet = {
        noPeralatan: "ALT-UJI1"
    };

    print("Data sebelum update:");
    tampilkan(d.peralatan, filterSet);

    printjson(d.peralatan.updateOne(
        filterSet,
        { $set: { status: "Perawatan" } }
    ));

    print("Data setelah update:");
    tampilkan(d.peralatan, filterSet);

    judul("11. UPDATE - Operator $inc");

    const filterInc = {
        noPeralatan: "ALT-UJI2"
    };

    print("Data sebelum update:");
    tampilkan(d.peralatan, filterInc);

    printjson(d.peralatan.updateOne(
        filterInc,
        { $inc: { stok: -1 } }
    ));

    print("Data setelah update:");
    tampilkan(d.peralatan, filterInc);

    judul("12. UPDATE - Operator Array");

    const filterArray = {
        noTransaksi: "TR-UJI1"
    };

    print("Data sebelum update:");
    tampilkan(d.penyewaan, filterArray);

    printjson(d.penyewaan.updateOne(
        filterArray,
        {
            $push: {
                items: contoh.items[1]
            },
            $inc: {
                totalBiaya: contoh.items[1].subtotal
            }
        }
    ));

    print("Data setelah update:");
    tampilkan(d.penyewaan, filterArray);

    judul("13. UPDATE - updateMany");

    const filterMany = {
        noPeralatan: { $in: kodeUji },
        stok: 0
    };

    print("Data sebelum update:");
    tampilkan(d.peralatan, filterMany);

    printjson(d.peralatan.updateMany(
        filterMany,
        { $set: { status: "Habis" } }
    ));

    print("Data setelah update:");
    tampilkan(d.peralatan, filterMany);

    // ==================================================
    // DELETE
    // ==================================================

    judul("14. DELETE - deleteOne");

    const filterDeleteOne = {
        noTransaksi: "TR-UJI1"
    };

    print("Data sebelum delete:");
    tampilkan(d.penyewaan, filterDeleteOne);

    printjson(d.penyewaan.deleteOne(
        filterDeleteOne
    ));

    print("Data setelah delete:");
    tampilkan(d.penyewaan, filterDeleteOne);

    judul("15. DELETE - deleteMany");

    const filterDeleteMany = {
        noPeralatan: { $in: kodeUji }
    };

    print("Data sebelum delete:");
    tampilkan(d.peralatan, filterDeleteMany);

    printjson(d.peralatan.deleteMany(
        filterDeleteMany
    ));

    print("Data setelah delete:");
    tampilkan(d.peralatan, filterDeleteMany);

    // ==================================================
    // VERIFIKASI DATA
    // ==================================================

    judul("HASIL VERIFIKASI CRUD");

    const jumlahAkhir = {
        peralatan: d.peralatan.countDocuments({}),
        penyewaan: d.penyewaan.countDocuments({})
    };

    print("Peralatan sebelum CRUD: " + jumlahAwal.peralatan);
    print("Peralatan setelah CRUD: " + jumlahAkhir.peralatan);

    print("Penyewaan sebelum CRUD: " + jumlahAwal.penyewaan);
    print("Penyewaan setelah CRUD: " + jumlahAkhir.penyewaan);

    if (
        jumlahAwal.peralatan !== jumlahAkhir.peralatan ||
        jumlahAwal.penyewaan !== jumlahAkhir.penyewaan ||
        d.peralatan.countDocuments(filterDeleteMany) !== 0 ||
        d.penyewaan.countDocuments(filterDeleteOne) !== 0
    ) {
        throw new Error("Verifikasi jumlah dokumen tidak berhasil.");
    }

    print("Verifikasi jumlah dokumen: LULUS");
    print("Seluruh operasi CRUD selesai.");
})();
