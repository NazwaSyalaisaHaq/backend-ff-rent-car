const express = require('express');
const router = express.Router();
const db = require('../db');

// Validation middleware for driver data
const validateDriverData = (req, res, next) => {
    const { namaLengkap, noTelp, email, alamatLengkap, JenisKelamin, tempatLahir, tanggalLahir, id_user } = req.body;

    if (!namaLengkap || !noTelp || !alamatLengkap || !JenisKelamin || !tempatLahir || !tanggalLahir || !id_user) {
        return res.status(400).json({ error: "Semua field yang diperlukan harus diisi" });
    }

    if (namaLengkap.length > 50) {
        return res.status(400).json({ error: "Nama Lengkap tidak boleh lebih dari 50 karakter" });
    }
    if (noTelp.length > 15) {
        return res.status(400).json({ error: "Nomor Telepon tidak boleh lebih dari 15 karakter" });
    }
    if (email && email.length > 100) {
        return res.status(400).json({ error: "Email tidak boleh lebih dari 100 karakter" });
    }
    if (alamatLengkap.length > 200) {
        return res.status(400).json({ error: "Alamat Lengkap tidak boleh lebih dari 200 karakter" });
    }
    if (tempatLahir.length > 45) {
        return res.status(400).json({ error: "Tempat Lahir tidak boleh lebih dari 45 karakter" });
    }
    if (JenisKelamin !== "Laki-Laki" && JenisKelamin !== "Perempuan") {
        return res.status(400).json({ error: "JenisKelamin harus 'Laki-Laki' atau 'Perempuan'" });
    }
    if (isNaN(Date.parse(tanggalLahir))) {
        return res.status(400).json({ error: "Format tanggalLahir tidak valid" });
    }
    if (!Number.isInteger(Number(id_user))) {
        return res.status(400).json({ error: "id_user harus berupa angka bulat" });
    }

    next();
};

// Check if user exists
const checkUserExists = (id_user, res, callback) => {
    const checkUserSql = "SELECT id_user FROM login WHERE id_user = ?";
    db.query(checkUserSql, [parseInt(id_user)], (err, result) => {
        if (err) {
            console.error(`[DB] Gagal memeriksa id_user: ${err.message}`);
            return res.status(500).json({ error: "Gagal memeriksa data pengguna", details: err.message });
        }
        if (result.length === 0) {
            return res.status(400).json({ error: `Pengguna dengan id_user ${id_user} tidak ditemukan` });
        }
        callback();
    });
};

// POST: Create a new driver
router.post("/", validateDriverData, (req, res) => {
    const { namaLengkap, noTelp, email, alamatLengkap, JenisKelamin, tempatLahir, tanggalLahir, id_user } = req.body;

    checkUserExists(id_user, res, () => {
        const sql = `
      INSERT INTO driver (
        namaLengkap, noTelp, email, alamatLengkap, JenisKelamin, tempatLahir, tanggalLahir, id_user
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

        db.query(
            sql,
            [
                namaLengkap.trim(),
                noTelp.trim(),
                email ? email.trim() : null,
                alamatLengkap.trim(),
                JenisKelamin,
                tempatLahir.trim(),
                tanggalLahir,
                parseInt(id_user),
            ],
            (err, result) => {
                if (err) {
                    console.error(`[DB] Gagal menambahkan driver: ${err.message}`);
                    return res.status(500).json({ error: "Gagal menyimpan data driver", details: err.message });
                }
                res.status(201).json({
                    message: "Driver berhasil ditambahkan",
                    idDriver: result.insertId,
                });
            }
        );
    });
});

// GET: Retrieve all drivers
router.get("/", (req, res) => {
    const sql = `
    SELECT 
      idDriver, 
      namaLengkap, 
      noTelp, 
      email, 
      alamatLengkap, 
      JenisKelamin, 
      tempatLahir, 
      tanggalLahir
    FROM driver
    ORDER BY idDriver DESC
  `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error(`[DB] Gagal mengambil data driver: ${err.message}`);
            return res.status(500).json({ error: "Gagal mengambil data driver", details: err.message });
        }
        res.json(results || []);
    });
});

// PUT: Update a driver
router.put("/:id", validateDriverData, (req, res) => {
    const { id } = req.params;
    const { namaLengkap, noTelp, email, alamatLengkap, JenisKelamin, tempatLahir, tanggalLahir, id_user } = req.body;

    if (!Number.isInteger(Number(id))) {
        return res.status(400).json({ error: "ID driver harus berupa angka bulat" });
    }

    checkUserExists(id_user, res, () => {
        const updateFields = {
            namaLengkap: namaLengkap.trim(),
            noTelp: noTelp.trim(),
            email: email ? email.trim() : null,
            alamatLengkap: alamatLengkap.trim(),
            JenisKelamin,
            tempatLahir: tempatLahir.trim(),
            tanggalLahir,
            id_user: parseInt(id_user),
        };

        const sql = "UPDATE driver SET ? WHERE idDriver = ?";

        db.query(sql, [updateFields, id], (err, result) => {
            if (err) {
                console.error(`[DB] Gagal mengupdate driver ID ${id}: ${err.message}`);
                return res.status(500).json({ error: "Gagal mengupdate data driver", details: err.message });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ error: `Driver dengan ID ${id} tidak ditemukan` });
            }

            res.json({
                message: `Driver dengan ID ${id} berhasil diupdate`,
                updatedDriver: { idDriver: id, ...updateFields },
            });
        });
    });
});

// DELETE: Delete a driver
router.delete("/:id", (req, res) => {
    const { id } = req.params;

    if (!Number.isInteger(Number(id))) {
        return res.status(400).json({ error: "ID driver harus berupa angka bulat" });
    }

    db.beginTransaction((err) => {
        if (err) {
            console.error(`[DB] Gagal memulai transaksi: ${err.message}`);
            return res.status(500).json({ error: "Gagal memulai transaksi", details: err.message });
        }

        const checkDriverSql = "SELECT idDriver FROM driver WHERE idDriver = ?";
        db.query(checkDriverSql, [id], (checkErr, checkResult) => {
            if (checkErr) {
                db.rollback(() => {
                    console.error(`[DB] Gagal memeriksa driver ID ${id}: ${checkErr.message}`);
                    return res.status(500).json({
                        error: "Gagal memeriksa data driver",
                        details: checkErr.message,
                    });
                });
                return;
            }

            if (checkResult.length === 0) {
                db.rollback(() => {
                    return res.status(404).json({
                        error: `Driver dengan ID ${id} tidak ditemukan`,
                    });
                });
                return;
            }

            const deleteSql = "DELETE FROM driver WHERE idDriver = ?";
            db.query(deleteSql, [id], (deleteErr, deleteResult) => {
                if (deleteErr) {
                    db.rollback(() => {
                        console.error(`[DB] Gagal menghapus driver ID ${id}: ${deleteErr.message}`);
                        return res.status(500).json({
                            error: "Gagal menghapus data driver",
                            details: deleteErr.message,
                        });
                    });
                    return;
                }

                db.commit((commitErr) => {
                    if (commitErr) {
                        db.rollback(() => {
                            console.error(`[DB] Gagal commit transaksi: ${commitErr.message}`);
                            return res.status(500).json({
                                error: "Gagal menyelesaikan transaksi",
                                details: commitErr.message,
                            });
                        });
                        return;
                    }

                    res.json({
                        message: `Driver dengan ID ${id} berhasil dihapus`,
                    });
                });
            });
        });
    });
});

module.exports = router;