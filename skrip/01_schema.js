// ==================================================
// FINAL PROJECT BASIS DATA LANJUT
// Kelompok 3 - Sistem Penyewaan Peralatan Camping
// 01_schema.js
// Pembuatan Collection dan Schema Validation
// ==================================================

const d = db.getSiblingDB("db_camping");

print("========================================");
print("PEMBUATAN DATABASE DAN COLLECTION");
print("========================================");

// Pengamanan agar data lama tidak terhapus
const collections = [
    "anggota",
    "cabang",
    "peralatan",
    "penyewaan",
    "ulasan"
];

if (d.getCollectionNames().some(n => collections.includes(n))) {
    throw new Error(
        "Collection sudah tersedia. Periksa database sebelum mengulang schema."
    );
}

// 1. Collection anggota
d.createCollection("anggota");

// 2. Collection cabang
d.createCollection("cabang");

// 3. Collection peralatan
d.createCollection("peralatan", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: [
                "noPeralatan",
                "kategori",
                "hargaSewa",
                "stok"
            ],
            properties: {
                kategori: {
                    bsonType: "string"
                },
                hargaSewa: {
                    bsonType: "number",
                    minimum: 0
                },
                stok: {
                    bsonType: "number",
                    minimum: 0
                }
            }
        }
    },
    validationLevel: "strict",
    validationAction: "error"
});

// 4. Collection penyewaan
d.createCollection("penyewaan", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: [
                "noTransaksi",
                "tanggalMulai",
                "noAnggota",
                "kodeCabang",
                "items",
                "totalBiaya"
            ],
            properties: {
                tanggalMulai: {
                    bsonType: "date"
                },
                items: {
                    bsonType: "array"
                },
                totalBiaya: {
                    bsonType: "number",
                    minimum: 0
                }
            }
        }
    },
    validationLevel: "strict",
    validationAction: "error"
});

// 5. Collection ulasan
d.createCollection("ulasan", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: [
                "noTransaksi",
                "noPeralatan",
                "bintang"
            ],
            properties: {
                bintang: {
                    bsonType: "number",
                    minimum: 1,
                    maximum: 5
                }
            }
        }
    },
    validationLevel: "strict",
    validationAction: "error"
});

print("Database: " + d.getName());
print("Collection yang berhasil dibuat:");
printjson(d.getCollectionNames());

// ==================================================
// PENGUJIAN SCHEMA VALIDATION
// ==================================================

print("\n========================================");
print("PENGUJIAN DATA TIDAK VALID");
print("========================================");

let berhasil = 0;

function coba(keterangan, operasi) {
    try {
        operasi();
        print("GAGAL: Data tidak ditolak - " + keterangan);
    } catch (e) {
        if (e.code === 121) {
            berhasil++;
            print(
                "DITOLAK (DocumentValidationFailure): "
                + keterangan
            );
        } else {
            throw e;
        }
    }
}

// Pengujian 1: Bintang melebihi batas
coba("Ulasan bintang 6", () =>
    d.ulasan.insertOne({
        noTransaksi: "TR-X",
        noPeralatan: "ALT-1",
        bintang: 6
    })
);

// Pengujian 2: Atribut wajib tidak tersedia
coba("Peralatan tanpa kategori", () =>
    d.peralatan.insertOne({
        noPeralatan: "ALT-X",
        hargaSewa: 1000,
        stok: 1
    })
);

// Pengujian 3: Tipe data tidak sesuai
coba("Stok bertipe teks", () =>
    d.peralatan.insertOne({
        noPeralatan: "ALT-X",
        kategori: "Tenda",
        hargaSewa: 1000,
        stok: "banyak"
    })
);

// Pengujian 4: Total biaya negatif
coba("Total biaya negatif", () =>
    d.penyewaan.insertOne({
        noTransaksi: "TR-X",
        tanggalMulai: new Date(),
        noAnggota: "MBR-01",
        kodeCabang: "CB-01",
        items: [],
        totalBiaya: -5000
    })
);

print("\n========================================");
print("HASIL PENGUJIAN");
print("========================================");
print("Berhasil ditolak: " + berhasil + "/4");

if (berhasil !== 4) {
    throw new Error("Pengujian validator belum berhasil seluruhnya.");
}

print("Pembuatan schema selesai.");