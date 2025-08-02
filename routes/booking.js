const express = require("express");
const router = express.Router();
const db = require("../db");

// Fungsi untuk validasi format tanggal (YYYY-MM-DD)
const isValidDate = (dateStr) => {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
};

// GET: Ambil semua pemesanan
router.get("/", (req, res) => {
  const sql = `
    SELECT 
      p.id_pemesanan,
      p.nama_customer AS namaCustomer,
      p.no_hp AS noHP,
      p.durasiSewa,
      p.tgl_sewa AS fromDate,
      p.tgl_kembali AS toDate,
      p.id_mobil,
      p.platNomor,
      p.jaminan,
      p.idOpsiSewa AS idopsisewa,
      p.status,
      m.nama_mobil AS namaMobil,
      o.JenisOpsiSewa AS opsiSewa
    FROM pemesanan p
    LEFT JOIN mobil m ON p.id_mobil = m.id_mobil
    LEFT JOIN opsisewa o ON p.idOpsiSewa = o.idopsisewa
    ORDER BY p.id_pemesanan DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Gagal mengambil data pemesanan dari DB:", err);
      return res.status(500).json({
        error: "Gagal mengambil data pemesanan dari database",
        details: err.message,
      });
    }

    const formattedResults = results.map((p) => ({
      ...p,
      fromDate: p.fromDate ? new Date(p.fromDate).toISOString().split('T')[0] : "",
      toDate: p.toDate ? new Date(p.toDate).toISOString().split('T')[0] : "",
    }));

    res.json(formattedResults || []);
  });
});

// GET: Ambil pemesanan berdasarkan ID
router.get("/:id", (req, res) => {
  const { id } = req.params;
  const sql = `
    SELECT 
      p.id_pemesanan,
      p.nama_customer AS namaCustomer,
      p.no_hp AS noHP,
      p.durasiSewa,
      p.tgl_sewa AS fromDate,
      p.tgl_kembali AS toDate,
      p.id_mobil,
      p.platNomor,
      p.jaminan,
      p.idOpsiSewa AS idopsisewa,
      p.status,
      m.nama_mobil AS namaMobil,
      o.JenisOpsiSewa AS opsiSewa
    FROM pemesanan p
    LEFT JOIN mobil m ON p.id_mobil = m.id_mobil
    LEFT JOIN opsisewa o ON p.idOpsiSewa = o.idopsisewa
    WHERE p.id_pemesanan = ?
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error(`Gagal mengambil pemesanan dengan ID ${id} dari DB:`, err);
      return res.status(500).json({
        error: "Gagal mengambil data pemesanan dari database",
        details: err.message,
      });
    }

    if (results.length === 0) {
      return res
        .status(404)
        .json({ error: `Pemesanan dengan ID ${id} tidak ditemukan.` });
    }

    const p = results[0];
    res.json({
      ...p,
      fromDate: p.fromDate ? new Date(p.fromDate).toISOString().split('T')[0] : "",
      toDate: p.toDate ? new Date(p.toDate).toISOString().split('T')[0] : "",
    });
  });
});

// POST: Tambah pemesanan baru
router.post("/", (req, res) => {
  const {
    nama_customer = req.body.namaCustomer,
    no_hp = req.body.noHP,
    durasiSewa,
    tgl_sewa = req.body.fromDate,
    tgl_kembali = req.body.toDate,
    id_mobil,
    platNomor,
    jaminan,
    idOpsiSewa = req.body.idopsisewa,
    status,
  } = req.body;

  console.log("Data diterima di /api/booking:", req.body);

  if (
    !nama_customer ||
    !no_hp ||
    !durasiSewa ||
    !tgl_sewa ||
    !tgl_kembali ||
    id_mobil === undefined ||
    !platNomor ||
    !jaminan ||
    idOpsiSewa === undefined ||
    !status
  ) {
    console.error("Validasi gagal. Data yang diterima:", req.body);
    return res
      .status(400)
      .json({ error: "Semua field yang diperlukan harus diisi" });
  }

  if (!isValidDate(tgl_sewa) || !isValidDate(tgl_kembali)) {
    return res.status(400).json({ error: "Format tanggal tidak valid. Gunakan YYYY-MM-DD." });
  }

  if (new Date(tgl_sewa) > new Date(tgl_kembali)) {
    return res.status(400).json({ error: "Tanggal mulai tidak boleh lebih besar dari tanggal selesai" });
  }

  const validDurasiSewa = ["Perhari", "Perminggu", "Perbulan"];
  if (!validDurasiSewa.includes(durasiSewa)) {
    return res.status(400).json({ error: "Durasi sewa tidak valid" });
  }

  const validJaminan = ["KTP", "STNK", "Motor"];
  if (!validJaminan.includes(jaminan)) {
    return res.status(400).json({ error: "Jaminan tidak valid" });
  }

  const validStatus = ["Selesai", "Berlangsung"];
  if (!validStatus.includes(status)) {
    return res.status(400).json({ error: "Status tidak valid" });
  }

  db.query("SELECT id_mobil FROM mobil WHERE id_mobil = ?", [id_mobil], (err, mobil) => {
    if (err || mobil.length === 0) {
      return res.status(400).json({ error: "Mobil tidak ditemukan" });
    }

    db.query(
      "SELECT idopsisewa FROM opsisewa WHERE idopsisewa = ?",
      [idOpsiSewa],
      (err, opsi) => {
        console.log("Hasil query opsisewa:", opsi, "Error:", err);
        if (err || opsi.length === 0) {
          return res.status(400).json({ error: "Opsi sewa tidak ditemukan" });
        }

        const sql = `
          INSERT INTO pemesanan (
            nama_customer, no_hp, durasiSewa, tgl_sewa, tgl_kembali, 
            id_mobil, platNomor, jaminan, idOpsiSewa, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        db.query(
          sql,
          [
            nama_customer.trim(),
            no_hp.trim(),
            durasiSewa,
            tgl_sewa,
            tgl_kembali,
            parseInt(id_mobil),
            platNomor.trim(),
            jaminan,
            parseInt(idOpsiSewa),
            status,
          ],
          (err, result) => {
            if (err) {
              console.error("Gagal menambahkan pemesanan ke DB:", err);
              return res.status(500).json({
                error: "Gagal menyimpan data pemesanan",
                details: err.message,
              });
            }
            res.status(201).json({
              message: "Pemesanan berhasil ditambahkan",
              id_pemesanan: result.insertId,
            });
          }
        );
      }
    );
  });
});

// PUT: Perbarui pemesanan
router.put("/:id", (req, res) => {
  const { id } = req.params;
  const {
    nama_customer = req.body.namaCustomer,
    no_hp = req.body.noHP,
    durasiSewa,
    tgl_sewa = req.body.fromDate,
    tgl_kembali = req.body.toDate,
    id_mobil,
    platNomor,
    jaminan,
    idOpsiSewa = req.body.idopsisewa,
    status,
  } = req.body;

  console.log("Data diterima di /api/booking/:id:", req.body);

  if (
    !nama_customer ||
    !no_hp ||
    !durasiSewa ||
    !tgl_sewa ||
    !tgl_kembali ||
    id_mobil === undefined || id_mobil === null ||
    !platNomor ||
    !jaminan ||
    idOpsiSewa === undefined || idOpsiSewa === null ||
    !status
  ) {
    console.error("Validasi gagal. Data yang diterima:", req.body);
    return res
      .status(400)
      .json({ error: "Semua field yang diperlukan harus diisi" });
  }

  if (!isValidDate(tgl_sewa) || !isValidDate(tgl_kembali)) {
    return res.status(400).json({ error: "Format tanggal tidak valid. Gunakan YYYY-MM-DD." });
  }

  if (new Date(tgl_sewa) > new Date(tgl_kembali)) {
    return res.status(400).json({ error: "Tanggal mulai tidak boleh lebih besar dari tanggal selesai" });
  }

  const validDurasiSewa = ["Perhari", "Perminggu", "Perbulan"];
  if (!validDurasiSewa.includes(durasiSewa)) {
    return res.status(400).json({ error: "Durasi sewa tidak valid" });
  }

  const validJaminan = ["KTP", "STNK", "Motor"];
  if (!validJaminan.includes(jaminan)) {
    return res.status(400).json({ error: "Jaminan tidak valid" });
  }

  const validStatus = ["Selesai", "Berlangsung"];
  if (!validStatus.includes(status)) {
    return res.status(400).json({ error: "Status tidak valid" });
  }

  db.query("SELECT id_mobil FROM mobil WHERE id_mobil = ?", [id_mobil], (err, mobil) => {
    if (err || mobil.length === 0) {
      return res.status(400).json({ error: "Mobil tidak ditemukan" });
    }

    db.query(
      "SELECT idopsisewa FROM opsisewa WHERE idopsisewa = ?",
      [idOpsiSewa],
      (err, opsi) => {
        if (err || opsi.length === 0) {
          return res.status(400).json({ error: "Opsi sewa tidak ditemukan" });
        }

        db.query(
          "SELECT id_pemesanan FROM pemesanan WHERE id_pemesanan = ?",
          [id],
          (err, booking) => {
            if (err || booking.length === 0) {
              return res
                .status(404)
                .json({ error: `Pemesanan dengan ID ${id} tidak ditemukan.` });
            }

            const sql = `
              UPDATE pemesanan SET 
                nama_customer = ?, 
                no_hp = ?, 
                durasiSewa = ?, 
                tgl_sewa = ?, 
                tgl_kembali = ?, 
                id_mobil = ?, 
                platNomor = ?, 
                jaminan = ?, 
                idOpsiSewa = ?, 
                status = ? 
              WHERE id_pemesanan = ?
            `;

            db.query(
              sql,
              [
                nama_customer.trim(),
                no_hp.trim(),
                durasiSewa,
                tgl_sewa,
                tgl_kembali,
                parseInt(id_mobil),
                platNomor.trim(),
                jaminan,
                parseInt(idOpsiSewa),
                status,
                id,
              ],
              (err, result) => {
                if (err) {
                  console.error(`Gagal mengupdate pemesanan dengan ID ${id} di DB:`, err);
                  return res.status(500).json({
                    error: "Gagal mengupdate data pemesanan di database",
                    details: err.message,
                  });
                }

                if (result.affectedRows === 0) {
                  return res
                    .status(404)
                    .json({ error: `Pemesanan dengan ID ${id} tidak ditemukan.` });
                }

                db.query(
                  `
                    SELECT 
                      p.id_pemesanan,
                      p.nama_customer AS namaCustomer,
                      p.no_hp AS noHP,
                      p.durasiSewa,
                      p.tgl_sewa AS fromDate,
                      p.tgl_kembali AS toDate,
                      p.id_mobil,
                      p.platNomor,
                      p.jaminan,
                      p.idOpsiSewa AS idopsisewa,
                      p.status,
                      m.nama_mobil AS namaMobil,
                      o.JenisOpsiSewa AS opsiSewa
                    FROM pemesanan p
                    LEFT JOIN mobil m ON p.id_mobil = m.id_mobil
                    LEFT JOIN opsisewa o ON p.idOpsiSewa = o.idopsisewa
                    WHERE p.id_pemesanan = ?
                  `,
                  [id],
                  (err, updatedResults) => {
                    if (err) {
                      console.error(`Gagal mengambil data terbaru untuk ID ${id}:`, err);
                      return res.status(500).json({
                        error: "Gagal mengambil data terbaru setelah pembaruan",
                        details: err.message,
                      });
                    }

                    const updatedBooking = updatedResults[0];
                    updatedBooking.fromDate = updatedBooking.fromDate ? new Date(updatedBooking.fromDate).toISOString().split('T')[0] : "";
                    updatedBooking.toDate = updatedBooking.toDate ? new Date(updatedBooking.toDate).toISOString().split('T')[0] : "";

                    console.log("Mengirim respons dengan data terbaru:", updatedBooking);
                    res.json({
                      message: "Pemesanan berhasil diperbarui!",
                      id_pemesanan: parseInt(id),
                      updatedBooking: updatedBooking,
                    });
                  }
                );
              }
            );
          }
        );
      }
    );
  });
});

// DELETE: Hapus pemesanan
router.delete("/:id", (req, res) => {
  const { id } = req.params;

  const selectSql = "SELECT id_pemesanan FROM pemesanan WHERE id_pemesanan = ?";
  db.query(selectSql, [id], (selectErr, selectResult) => {
    if (selectErr) {
      console.error(`Gagal memeriksa pemesanan dengan ID ${id} di DB:`, selectErr);
      return res.status(500).json({
        error: "Gagal memeriksa data pemesanan di database",
        details: selectErr.message,
      });
    }

    if (selectResult.length === 0) {
      return res
        .status(404)
        .json({ error: `Pemesanan dengan ID ${id} tidak ditemukan.` });
    }

    const deleteSql = "DELETE FROM pemesanan WHERE id_pemesanan = ?";
    db.query(deleteSql, [id], (deleteErr, deleteResult) => {
      if (deleteErr) {
        console.error(`Gagal menghapus pemesanan dengan ID ${id} di DB:`, deleteErr);
        return res.status(500).json({
          error: "Gagal menghapus data pemesanan dari database",
          details: deleteErr.message,
        });
      }

      if (deleteResult.affectedRows === 0) {
        return res
          .status(404)
          .json({ error: `Pemesanan dengan ID ${id} tidak ditemukan.` });
      }

      res.json({
        message: `Pemesanan dengan ID ${id} berhasil dihapus.`,
      });
    });
  });
});

module.exports = router;