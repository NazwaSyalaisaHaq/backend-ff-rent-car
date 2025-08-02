const express = require("express");
const router = express.Router();
const db = require("../db");
const multer = require("multer");
const path = require("path");

function parsePrice(priceString) {
    if (typeof priceString !== "string") {
        const num = parseFloat(priceString);
        return isNaN(num) ? null : num;
    }

    const cleanedString = priceString.replace(/\./g, "").replace(/,/g, ".");
    const num = parseFloat(cleanedString);
    return isNaN(num) ? null : num;
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "public/uploads/mobil/");
    },
    filename: function (req, file, cb) {
        cb(
            null,
            file.fieldname + "-" + Date.now() + path.extname(file.originalname)
        );
    },
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const mimetype = allowedTypes.test(file.mimetype);
    const extname = allowedTypes.test(
        path.extname(file.originalname).toLowerCase()
    );

    if (mimetype && extname) {
        return cb(null, true);
    }
    cb(
        new Error("Error: Hanya file gambar (jpeg, jpg, png, gif) yang diizinkan!"),
        false
    );
};

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: fileFilter,
});

router.post(
    "/",
    upload.single("gambar"),
    (req, res) => {
        const {
            nama_mobil,
            merk_mobil,
            nomor_plat,
            status_mobil,
            id_user,
            transmisi,
            idBahanBakar,
            harga_sewa_per_hari,
            harga_sewa_per_minggu,
            harga_sewa_per_bulan,
            jumlah_kursi,
            tahun,
        } = req.body;

        const namaFileGambar = req.file ? req.file.filename : null;

        if (
            !nama_mobil ||
            !merk_mobil ||
            !nomor_plat ||
            !status_mobil ||
            id_user === undefined ||
            !transmisi ||
            idBahanBakar === undefined ||
            harga_sewa_per_hari === undefined ||
            harga_sewa_per_minggu === undefined ||
            harga_sewa_per_bulan === undefined ||
            jumlah_kursi === undefined ||
            !tahun
        ) {
            return res
                .status(400)
                .json({ error: "Semua field teks yang diperlukan harus diisi" });
        }

        const validStatusMobil = ["Tersedia", "Disewa", "Dalam Perbaikan"];
        let dbStatusMobil = status_mobil;
        if (!validStatusMobil.includes(status_mobil)) {
        }

        let dbTransmisi = transmisi;
        if (transmisi === "AutoMatic") {
            dbTransmisi = "AutoMatic";
        } else if (transmisi !== "Manual" && transmisi !== "AutoMatic") {
        }

        const parsedHargaSewaPerHari = parsePrice(harga_sewa_per_hari);
        const parsedHargaSewaPerMinggu = parsePrice(harga_sewa_per_minggu);
        const parsedHargaSewaPerBulan = parsePrice(harga_sewa_per_bulan);

        if (
            parsedHargaSewaPerHari === null ||
            parsedHargaSewaPerMinggu === null ||
            parsedHargaSewaPerBulan === null
        ) {
            return res.status(400).json({ error: "Format harga tidak valid." });
        }

        const tahun_mobil_db = String(tahun);

        const sql = `
    INSERT INTO mobil (
        nama_mobil, merk_mobil, nomor_plat, status_mobil, id_user, transmisi,
        idBahanBakar, HargaSewaPerHari, HargaSewaPerMinggu,
        HargaSewaPerBulan, jumlah_kursi, tahun_mobil, gambar
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

        db.query(
            sql,
            [
                nama_mobil.trim(),
                merk_mobil.trim(),
                nomor_plat.trim(),
                dbStatusMobil,
                parseInt(id_user),
                dbTransmisi,
                parseInt(idBahanBakar),
                parsedHargaSewaPerHari,
                parsedHargaSewaPerMinggu,
                parsedHargaSewaPerBulan,
                parseInt(jumlah_kursi),
                tahun_mobil_db,
                namaFileGambar,
            ],
            (err, result) => {
                if (err) {
                    console.error("Gagal menambahkan mobil ke DB:", err);
                    return res.status(500).json({
                        error: "Gagal menyimpan data mobil",
                        details: err.message,
                    });
                }
                res.status(201).json({
                    message: "Mobil berhasil ditambahkan",
                    id_mobil: result.insertId,
                    gambar_url: namaFileGambar
                        ? `/uploads/mobil/${namaFileGambar}`
                        : null,
                });
            }
        );
    },

    (error, req, res, next) => {
        if (error instanceof multer.MulterError) {
            console.error("Multer Error:", error);
            return res.status(400).json({ error: `Multer error: ${error.message}` });
        } else if (error) {
            console.error("File Upload Error:", error);
            return res.status(400).json({ error: error.message });
        }
        next();
    }
);

router.get("/", (req, res) => {
    const sql = `
        SELECT 
            m.id_mobil, 
            m.nama_mobil, 
            m.merk_mobil, 
            m.nomor_plat, 
            m.status_mobil, 
            m.transmisi,
            m.HargaSewaPerHari, 
            m.HargaSewaPerMinggu, 
            m.HargaSewaPerBulan, 
            m.jumlah_kursi, 
            m.tahun_mobil, 
            m.gambar,
            b.JenisBahanBakar,
            l.username AS nama_penginput
        FROM mobil m
        LEFT JOIN bahanbakar b ON m.idBahanBakar = b.idBahanBakar
        LEFT JOIN login l ON m.id_user = l.id_user 
        ORDER BY m.id_mobil DESC; 
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error("Error mengambil data mobil dari DB:", err);
            return res
                .status(500)
                .json({ error: "Gagal mengambil data mobil dari database" });
        }
        res.json(results || []);
    });
});

router.put(
    "/:id",
    upload.single("gambar"),
    async (req, res) => {
        const { id } = req.params;
        const {
            nama_mobil,
            merk_mobil,
            nomor_plat,
            status_mobil,
            id_user,
            transmisi,
            idBahanBakar,
            harga_sewa_per_hari,
            harga_sewa_per_minggu,
            harga_sewa_per_bulan,
            jumlah_kursi,
            tahun,
        } = req.body;

        if (
            !nama_mobil ||
            !merk_mobil ||
            !nomor_plat ||
            !status_mobil ||
            !id_user ||
            !transmisi ||
            !idBahanBakar ||
            harga_sewa_per_hari === undefined ||
            harga_sewa_per_minggu === undefined ||
            harga_sewa_per_bulan === undefined ||
            !jumlah_kursi ||
            !tahun
        ) {
            return res
                .status(400)
                .json({ error: "Semua field teks yang diperlukan harus diisi" });
        }

        const parsedHargaSewaPerHari = parsePrice(harga_sewa_per_hari);
        const parsedHargaSewaPerMinggu = parsePrice(harga_sewa_per_minggu);
        const parsedHargaSewaPerBulan = parsePrice(harga_sewa_per_bulan);

        if (
            parsedHargaSewaPerHari === null ||
            parsedHargaSewaPerMinggu === null ||
            parsedHargaSewaPerBulan === null
        ) {
            return res.status(400).json({ error: "Format harga tidak valid." });
        }

        let updateFields = {
            nama_mobil: nama_mobil.trim(),
            merk_mobil: merk_mobil.trim(),
            nomor_plat: nomor_plat.trim(),
            status_mobil: status_mobil,
            id_user: parseInt(id_user),
            transmisi: transmisi === "AutoMatic" ? "AutoMatic" : transmisi,
            idBahanBakar: parseInt(idBahanBakar),
            HargaSewaPerHari: parsedHargaSewaPerHari,
            HargaSewaPerMinggu: parsedHargaSewaPerMinggu,
            HargaSewaPerBulan: parsedHargaSewaPerBulan,
            jumlah_kursi: parseInt(jumlah_kursi),
            tahun_mobil: String(tahun),
        };

        if (req.file) {
            updateFields.gambar = req.file.filename;
        } else {
        }

        const sql = "UPDATE mobil SET ? WHERE id_mobil = ?";

        db.query(sql, [updateFields, id], (err, result) => {
            if (err) {
                console.error(`Gagal mengupdate mobil dengan ID ${id} di DB:`, err);
                return res.status(500).json({
                    error: "Gagal mengupdate data mobil di database",
                    details: err.message,
                });
            }

            if (result.affectedRows === 0) {
                return res
                    .status(404)
                    .json({ error: `Mobil dengan ID ${id} tidak ditemukan.` });
            }

            const updatedCarData = {
                id_mobil: parseInt(id),
                ...updateFields,
            };

            if (req.file) {
                updatedCarData.gambar_url = `/uploads/mobil/${req.file.filename}`;
            }

            res.json({
                message: `Mobil dengan ID ${id} berhasil diupdate.`,
                updatedCar: updatedCarData,
            });
        });
    },

    (error, req, res, next) => {
        if (error instanceof multer.MulterError) {
            console.error("Multer Error (PUT):", error);
            return res.status(400).json({ error: `Multer error: ${error.message}` });
        } else if (error) {
            console.error("File Upload Error (PUT):", error);
            return res.status(400).json({ error: error.message });
        }
        next();
    }
);

// New DELETE route to handle car deletion
router.delete("/:id", (req, res) => {
    const { id } = req.params;

    // First, check if the car exists and get the image filename
    const selectSql = "SELECT gambar FROM mobil WHERE id_mobil = ?";
    db.query(selectSql, [id], (selectErr, selectResult) => {
        if (selectErr) {
            console.error(`Gagal memeriksa mobil dengan ID ${id} di DB:`, selectErr);
            return res.status(500).json({
                error: "Gagal memeriksa data mobil di database",
                details: selectErr.message,
            });
        }

        if (selectResult.length === 0) {
            return res
                .status(404)
                .json({ error: `Mobil dengan ID ${id} tidak ditemukan.` });
        }

        // Delete the car from the database
        const deleteSql = "DELETE FROM mobil WHERE id_mobil = ?";
        db.query(deleteSql, [id], (deleteErr, deleteResult) => {
            if (deleteErr) {
                console.error(`Gagal menghapus mobil dengan ID ${id} di DB:`, deleteErr);
                return res.status(500).json({
                    error: "Gagal menghapus data mobil dari database",
                    details: deleteErr.message,
                });
            }

            if (deleteResult.affectedRows === 0) {
                return res
                    .status(404)
                    .json({ error: `Mobil dengan ID ${id} tidak ditemukan.` });
            }

            res.json({
                message: `Mobil dengan ID ${id} berhasil dihapus.`,
            });
        });
    });
});

module.exports = router;