// ==================================================
// PEMBANGKITAN DATA AWAL DAN DATA SINTETIS
// ==================================================

(() => {
    const d = db.getSiblingDB(process.env.CAMPING_DB || "db_camping");

    // Konfigurasi pembangkitan data
    const SEED = 2026;
    // Reset dokumen memerlukan persetujuan eksplisit sesuai nama database.
    const RESET_DATA = process.env.CAMPING_RESET_DB === d.getName();
    const TARGET = { cabang: 30, anggota: 300, peralatan: 80, penyewaan: 5000 };
    const HARI = 86400000;
    const tanggal = s => new Date(s + "T00:00:00Z");
    const tambahHari = (t, n) => new Date(t.getTime() + n * HARI);
    const pad = (n, len = 2) => String(n).padStart(len, "0");
    const namaKoleksi = ["cabang", "anggota", "peralatan", "penyewaan", "ulasan"];

    // Generator bilangan acak dengan fixed seed
    function mulberry32(a) {
        return function () {
            a |= 0;
            a = a + 0x6D2B79F5 | 0;
            let t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    const rnd = mulberry32(SEED);
    const acak = (min, max) => min + Math.floor(rnd() * (max - min + 1));
    const pilih = arr => arr[acak(0, arr.length - 1)];

    // ==================================================
    // MIGRASI DATA UTS
    // ==================================================

    // 1. Data cabang dan staf (embedding)
    const cabang = [
        { kodeCabang: "CB-01", noTelepon: "628110001", alamat: { jalan: "Jl. Raya", kota: "Badung", provinsi: "Bali", kodePos: "80361" }, staf: [{ noStaf: "STF-11", nama: "Budi", jabatan: "Kasir", gaji: 3000000 }, { noStaf: "STF-12", nama: "Andi", jabatan: "Kasir", gaji: 3000000 }] },
        { kodeCabang: "CB-02", noTelepon: "628220002", alamat: { jalan: "Jl. Renon", kota: "Denpasar", provinsi: "Bali", kodePos: "80116" }, staf: [{ noStaf: "STF-21", nama: "Casey", jabatan: "Admin", gaji: 3200000 }] }
    ];
    // 2. Data anggota
    const anggota = [
        ["MBR-01", "Lianita Devina", "Jl. Melati 1", "2026-01-15"],
        ["MBR-02", "Citra Lestari", "Jl. Mawar 2", "2026-02-20"],
        ["MBR-03", "Welly Lovythama", "Jl. Kenanga 3", "2026-03-10"],
        ["MBR-04", "Amrita Indrasuari", "Jl. Cempaka 4", "2026-04-05"],
        ["MBR-05", "Ayu Ghianna", "Jl. Nakula 5", "2026-05-12"],
        ["MBR-06", "Liana Prasetya", "Jl. Arjuna 7", "2026-06-01"]
    ].map(([noAnggota, namaLengkap, alamat, daftar]) => ({ noAnggota, namaLengkap, alamat, tanggalPendaftaran: tanggal(daftar) }));
    // 3. Data peralatan
    const peralatan = [
        ["ALT-1", "Tenda", "Best", "Dome", 4, 50000, 15000, 10, "CB-01"],
        ["ALT-2", "Kompor", "Moyoko", "1 Burner", 1, 20000, 5000, 5, "CB-01"],
        ["ALT-3", "Sleeping Bag", "Nyenyak", "Single", 1, 15000, 5000, 12, "CB-01"],
        ["ALT-4", "Tenda", "Best", "Dome", 4, 50000, 15000, 8, "CB-02"],
        ["ALT-5", "Tenda", "Best", "Big", 6, 70000, 20000, 4, "CB-01"],
        ["ALT-6", "Sleeping Bag", "Nyenyak", "Single", 1, 15000, 5000, 12, "CB-02"]
    ].map(([noPeralatan, kategori, merk, tipe, kapasitas, hargaSewa, biayaDenda, stok, kodeCabang]) => ({ noPeralatan, kategori, merk, hargaSewa, biayaDenda, stok, status: "Tersedia", kodeCabang, spesifikasi: kategori === "Tenda" ? { tipe, kapasitas } : { tipe } }));
    // 4. Data transaksi penyewaan
    const transaksiUTS = [
        ["TR-001", "2026-08-01", "2026-08-03", 2, 140000, 0, "MBR-01", "STF-11"],
        ["TR-002", "2026-08-05", "2026-08-06", 1, 15000, 0, "MBR-02", "STF-12"],
        ["TR-003", "2026-08-10", "2026-08-13", 3, 195000, 0, "MBR-03", "STF-21"],
        ["TR-004", "2026-08-15", "2026-08-16", 1, 20000, 0, "MBR-04", "STF-11"],
        ["TR-005", "2026-08-18", "2026-08-20", 2, 130000, 0, "MBR-05", "STF-12"],
        ["TR-006", "2026-08-22", "2026-08-23", 1, 50000, 0, "MBR-01", "STF-21"],
        ["TR-007", "2026-08-25", "2026-08-27", 2, 180000, 0, "MBR-06", "STF-11"],
        ["TR-008", "2026-08-28", "2026-08-30", 2, 100000, 15000, "MBR-03", "STF-21"]
    ];
    // 5. Data detail penyewaan dan ulasan
    const detailUTS = [
        ["TR-001", "ALT-1", 5, "Kokoh"],
        ["TR-001", "ALT-2", 4, "Api stabil"],
        ["TR-002", "ALT-3", 5, "Sangat hangat"],
        ["TR-003", "ALT-4", 5, "Bersih"],
        ["TR-003", "ALT-6", 5, "Wangi"],
        ["TR-004", "ALT-2", 3, "Pemantik macet"],
        ["TR-005", "ALT-1", 4, "Cukup luas"],
        ["TR-005", "ALT-3", 4, "Lumayan"],
        ["TR-006", "ALT-4", 5, "Praktis pasang"],
        ["TR-007", "ALT-5", 5, "Sangat luas"],
        ["TR-007", "ALT-2", 3, "Susah nyala"],
        ["TR-008", "ALT-4", 4, "Bagus, bahan tenda tebal"]
    ];
    // Transformasi transaksi dan detail penyewaan ke model dokumen
    const penyewaan = [], ulasan = [];
    const buatItem = (alat, durasi) => ({ noPeralatan: alat.noPeralatan, kategori: alat.kategori, merk: alat.merk, hargaSewa: alat.hargaSewa, subtotal: alat.hargaSewa * durasi });
    for (const [noTransaksi, mulai, kembali, durasiSewa, totalBiaya, totalDenda, noAnggota, noStaf] of transaksiUTS) {
        const c = cabang.find(x => x.staf.some(s => s.noStaf === noStaf));
        const s = c.staf.find(x => x.noStaf === noStaf);
        const rincian = detailUTS.filter(x => x[0] === noTransaksi);
        const items = rincian.map(x => buatItem(peralatan.find(a => a.noPeralatan === x[1]), durasiSewa));
        penyewaan.push({ noTransaksi, tanggalMulai: tanggal(mulai), tanggalPengembalian: tanggal(kembali), durasiSewa, totalBiaya, totalDenda, noAnggota, noStaf, namaStaf: s.nama, kodeCabang: c.kodeCabang, items });
        for (const [, noPeralatan, bintang, komentar] of rincian) ulasan.push({ noTransaksi, noPeralatan, noAnggota, bintang, komentar });
    }

    // ==================================================
    // PEMBANGKITAN DATA SINTETIS
    // ==================================================

    // 1. Data cabang dan staf sintetis
    const lokasi = [ ["Denpasar","80116"], ["Badung","80361"], ["Gianyar","80511"], ["Tabanan","82111"], ["Bangli","80611"], ["Klungkung","80711"], ["Karangasem","80811"], ["Buleleng","81111"], ["Jembrana","82211"] ];
    for (let i = 3; i <= TARGET.cabang; i++) {
        const [kota, kodePos] = pilih(lokasi);
        const kode = pad(i);
        cabang.push({ kodeCabang: "CB-" + kode, noTelepon: "SIM-" + kode, alamat: { jalan: "Jl. Simulasi " + i, kota, provinsi: "Bali", kodePos }, staf: [ { noStaf: "STF-S" + kode + "-1", nama: "Staf Simulasi " + kode + "-1", jabatan: "Kasir", gaji: acak(30, 36) * 100000 }, { noStaf: "STF-S" + kode + "-2", nama: "Staf Simulasi " + kode + "-2", jabatan: "Admin", gaji: acak(32, 40) * 100000 } ] });
    }
    // 2. Data anggota sintetis
    const jalan = ["Melati","Mawar","Kenanga","Cempaka","Nakula","Arjuna"];
    for (let i = 7; i <= TARGET.anggota; i++) {
        anggota.push({ noAnggota: "MBR-" + pad(i), namaLengkap: "Anggota Simulasi " + pad(i, 3), alamat: "Jl. " + pilih(jalan) + " Simulasi " + i, tanggalPendaftaran: tambahHari(tanggal("2026-01-01"), acak(0, 179)) });
    }
    // 3. Data peralatan sintetis
    const katalog = [
        { kategori:"Tenda", merk:"Best", spesifikasi:{tipe:"Dome",kapasitas:4}, hargaSewa:50000, biayaDenda:15000 },
        { kategori:"Tenda", merk:"Best", spesifikasi:{tipe:"Big",kapasitas:6}, hargaSewa:70000, biayaDenda:20000 },
        { kategori:"Kompor", merk:"Moyoko", spesifikasi:{tipe:"1 Burner"}, hargaSewa:20000, biayaDenda:5000 },
        { kategori:"Kompor", merk:"Moyoko", spesifikasi:{tipe:"2 Burner"}, hargaSewa:30000, biayaDenda:7000 },
        { kategori:"Sleeping Bag", merk:"Nyenyak", spesifikasi:{tipe:"Single"}, hargaSewa:15000, biayaDenda:5000 }
    ];
    for (let i = 7; i <= TARGET.peralatan; i++) {
        // Alokasi minimal dua dokumen peralatan per cabang sintetis
        const offset = i - 7;
        const c = offset < 56 ? cabang[2 + offset % 28] : cabang[(offset - 56) % cabang.length];
        const tipe = pilih(katalog);
        const stok = offset < 28 ? acak(1, 15) : acak(0, 20);
        peralatan.push({ noPeralatan:"ALT-" + i, ...tipe, spesifikasi:{...tipe.spesifikasi}, stok, status:stok === 0 ? "Habis" : "Tersedia", kodeCabang:c.kodeCabang });
    }
    // 4. Data transaksi penyewaan dan ulasan sintetis
    const komentarBintang = {1:["Tidak memuaskan","Perlu perbaikan"],2:["Kurang baik","Sulit digunakan"],3:["Cukup baik","Perlu ditingkatkan"],4:["Bagus","Sesuai kebutuhan"],5:["Sangat baik","Sangat puas"]};
    for (let i = 9; i <= TARGET.penyewaan; i++) {
        const c = pilih(cabang);
        const s = pilih(c.staf);
        const a = pilih(anggota);
        const tersedia = peralatan.filter(x => x.kodeCabang === c.kodeCabang && x.stok > 0);
        const banyak = acak(1, Math.min(3, tersedia.length));
        const pilihan = tersedia.slice();
        const alat = [];
        for (let j = 0; j < banyak; j++) alat.push(pilihan.splice(acak(0, pilihan.length - 1), 1)[0]);
        const durasiSewa = acak(1, 4);
        const tanggalMulai = tambahHari(tanggal("2026-07-01"), acak(0, 148));
        const items = alat.map(x => buatItem(x, durasiSewa));
        const totalBiaya = items.reduce((sum, x) => sum + x.subtotal, 0);
        const totalDenda = rnd() < 0.1 ? pilih(alat).biayaDenda : 0;
        const noTransaksi = "TR-" + pad(i, 3);
        penyewaan.push({ noTransaksi, tanggalMulai, tanggalPengembalian:tambahHari(tanggalMulai, durasiSewa), durasiSewa, totalBiaya, totalDenda, noAnggota:a.noAnggota, noStaf:s.noStaf, namaStaf:s.nama, kodeCabang:c.kodeCabang, items });
        for (const item of items) {
            const bintang = acak(1, 5);
            ulasan.push({ noTransaksi, noPeralatan:item.noPeralatan, noAnggota:a.noAnggota, bintang, komentar:pilih(komentarBintang[bintang]) });
        }
    }

    // ==================================================
    // PEMERIKSAAN KONSISTENSI DATA
    // ==================================================

    // Pemeriksaan jumlah dokumen dan keunikan kode
    const data = { cabang, anggota, peralatan, penyewaan, ulasan };
    function wajib(kondisi, pesan) { if (!kondisi) throw new Error(pesan); }
    for (const [nama, n] of Object.entries(TARGET)) wajib(data[nama].length === n, "Jumlah salah: " + nama);
    const kunci = { cabang:"kodeCabang", anggota:"noAnggota", peralatan:"noPeralatan", penyewaan:"noTransaksi" };
    for (const [n,k] of Object.entries(kunci)) wajib(new Set(data[n].map(x => x[k])).size === data[n].length, "ID duplikat: " + n);
    // Pemetaan referensi antardokumen
    const mapCabang = new Map(cabang.map(x => [x.kodeCabang,x]));
    const mapAnggota = new Map(anggota.map(x => [x.noAnggota,x]));
    const mapAlat = new Map(peralatan.map(x => [x.noPeralatan,x]));
    const mapSewa = new Map(penyewaan.map(x => [x.noTransaksi,x]));
    for (const a of peralatan) wajib(mapCabang.has(a.kodeCabang) && a.stok >= 0, "Peralatan tidak konsisten: " + a.noPeralatan);
    // Pemeriksaan referensi, durasi, dan total biaya penyewaan
    let jumlahItem = 0;
    for (const t of penyewaan) {
        const c = mapCabang.get(t.kodeCabang), a = mapAnggota.get(t.noAnggota);
        wajib(c && c.staf.some(s => s.noStaf===t.noStaf && s.nama===t.namaStaf) && a && a.tanggalPendaftaran <= t.tanggalMulai, "Referensi transaksi salah: " + t.noTransaksi);
        wajib(t.tanggalPengembalian - t.tanggalMulai === t.durasiSewa * HARI, "Tanggal salah: " + t.noTransaksi);
        wajib(t.items.length > 0 && new Set(t.items.map(x => x.noPeralatan)).size===t.items.length && t.totalBiaya===t.items.reduce((sum,x)=>sum+x.subtotal,0), "Item/total salah: " + t.noTransaksi);
        for (const x of t.items) wajib(mapAlat.has(x.noPeralatan) && mapAlat.get(x.noPeralatan).kodeCabang===t.kodeCabang && x.subtotal===x.hargaSewa*t.durasiSewa, "Item salah cabang/biaya: " + t.noTransaksi);
        jumlahItem += t.items.length;
    }
    // Pemeriksaan keterkaitan ulasan dengan item penyewaan
    const pasanganUlasan = new Set();
    for (const u of ulasan) {
        const t=mapSewa.get(u.noTransaksi), key=u.noTransaksi+"|"+u.noPeralatan;
        wajib(t && t.noAnggota===u.noAnggota && t.items.some(x => x.noPeralatan===u.noPeralatan) && Number.isInteger(u.bintang) && u.bintang>=1 && u.bintang<=5 && !pasanganUlasan.has(key), "Ulasan salah: " + key);
        pasanganUlasan.add(key);
    }
    wajib(jumlahItem===ulasan.length, "Jumlah ulasan tidak sama dengan jumlah item.");

    // ==================================================
    // PENYIMPANAN DATA KE MONGODB
    // ==================================================

    // Pemeriksaan keberadaan collection dan pengamanan data
    const ada = d.getCollectionNames();
    wajib(namaKoleksi.every(n => ada.includes(n)), "Collection belum lengkap. Schema database belum tersedia.");
    const sebelum = namaKoleksi.map(n => ({ nama:n, jumlah:d[n].countDocuments({}) }));
    if (sebelum.some(x => x.jumlah > 0) && !RESET_DATA) {
        print("DATA SEED - " + d.getName());
        print("Fixed seed: " + SEED);
        for (const x of sebelum) print(x.nama + ": " + x.jumlah + " dokumen");
        if (!sebelum.every(x => x.jumlah === data[x.nama].length)) {
            throw new Error("Jumlah dokumen berbeda dari target seed. Reset memerlukan CAMPING_RESET_DB sesuai nama database.");
        }
        print("Jumlah dokumen sesuai target. Data yang tersedia dipertahankan.");
        print("Pembangkitan ulang tidak dilakukan karena reset belum diaktifkan.");
        return;
    }
    // Pengosongan dokumen tanpa menghapus schema validation
    if (RESET_DATA) {
        print("Reset dokumen: " + d.getName());
        for (const n of ["ulasan", "penyewaan", "peralatan", "anggota", "cabang"]) {
            d[n].deleteMany({});
        }
    }
    // Penyisipan data dalam batch 1.000 dokumen
    for (const n of namaKoleksi) {
        for (let i = 0; i < data[n].length; i += 1000) d[n].insertMany(data[n].slice(i, i + 1000));
    }
    // ==================================================
    // HASIL PEMBANGKITAN DATA
    // ==================================================

    print("========================================");
    print("DATA SEED - " + d.getName());
    print("Fixed seed: " + SEED);
    print("========================================");
    for (const n of namaKoleksi) {
        const aktual=d[n].countDocuments({});
        wajib(aktual===data[n].length, "Jumlah di Atlas berbeda: "+n);
        print(n + ": " + aktual + " dokumen");
    }
    print("Data UTS: 8 transaksi, 12 ulasan.");
    print("Transaksi sintetis: " + (penyewaan.length - 8));
    print("Pemeriksaan referensi, tanggal, total biaya, ID, dan ulasan: LULUS.");
    print("Seed selesai.");
})();
