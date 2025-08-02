// @ts-nocheck
const express = require("express");
const router = express.Router();
const db = require("../db");
const authenticate = require("../middleware/authenticate"); // 🔒 Tambah ini

// ✅ Endpoint: Statistik Dashboard berdasarkan Tahun (butuh login)
router.get("/", authenticate, (req, res) => {
  const { year } = req.query;
  const yearNum = year || new Date().getFullYear();

  const sql = `
    SELECT 
      (SELECT COUNT(*) FROM mobil WHERE status_mobil = 'Tersedia') AS totalCars,
      (SELECT COUNT(*) FROM pemesanan WHERE YEAR(tgl_sewa) = ?) AS totalRentals,

      (SELECT COALESCE(SUM(
        CASE 
          WHEN UPPER(p.durasiSewa) = 'PERHARI' AND DATEDIFF(p.tgl_kembali, p.tgl_sewa) > 0 THEN DATEDIFF(p.tgl_kembali, p.tgl_sewa) * m.HargaSewaPerHari
          WHEN UPPER(p.durasiSewa) = 'PERMINGGU' AND DATEDIFF(p.tgl_kembali, p.tgl_sewa) > 0 THEN CEIL(DATEDIFF(p.tgl_kembali, p.tgl_sewa) / 7) * m.HargaSewaPerMinggu
          WHEN UPPER(p.durasiSewa) = 'PERBULAN' AND DATEDIFF(p.tgl_kembali, p.tgl_sewa) > 0 THEN CEIL(DATEDIFF(p.tgl_kembali, p.tgl_sewa) / 30) * m.HargaSewaPerBulan
          ELSE 0
        END
      ), 0) 
      FROM pemesanan p
      LEFT JOIN mobil m ON p.id_mobil = m.id_mobil
      WHERE p.status = 'Selesai' AND YEAR(p.tgl_sewa) = ?) AS totalIncome,

      (SELECT JSON_ARRAYAGG(
        JSON_OBJECT('month', monthName, 'count', COALESCE(count, 0))
      )
      FROM (
        SELECT 
          m.monthNum,
          m.monthName,
          COUNT(p.tgl_sewa) AS count
        FROM (
          SELECT 1 AS monthNum, 'Januari' AS monthName UNION
          SELECT 2, 'Februari' UNION
          SELECT 3, 'Maret' UNION
          SELECT 4, 'April' UNION
          SELECT 5, 'Mei' UNION
          SELECT 6, 'Juni' UNION
          SELECT 7, 'Juli' UNION
          SELECT 8, 'Agustus' UNION
          SELECT 9, 'September' UNION
          SELECT 10, 'Oktober' UNION
          SELECT 11, 'November' UNION
          SELECT 12, 'Desember'
        ) AS m
        LEFT JOIN pemesanan p 
          ON MONTH(p.tgl_sewa) = m.monthNum AND YEAR(p.tgl_sewa) = ?
        GROUP BY m.monthNum, m.monthName
        ORDER BY m.monthNum
      ) AS rentalStats) AS rentalStats,

      (SELECT JSON_ARRAYAGG(
        JSON_OBJECT('brand', brand, 'count', count)
      )
      FROM (
        SELECT m.merk_mobil AS brand, COUNT(*) AS count
        FROM pemesanan p
        LEFT JOIN mobil m ON p.id_mobil = m.id_mobil
        WHERE YEAR(tgl_sewa) = ? AND tgl_sewa IS NOT NULL
        GROUP BY m.merk_mobil
        ORDER BY count DESC
        LIMIT 5
      ) AS topBookings) AS topBookings,

      ? AS currentYear
  `;

  db.query(sql, [yearNum, yearNum, yearNum, yearNum, yearNum], (err, results) => {
    if (err) {
      console.error("Error fetching dashboard data:", err);
      return res.status(500).json({ error: "Failed to fetch dashboard data" });
    }

    const data = results[0] || {};
    let rentalStats = [];
    let topBookings = [];

    try {
      rentalStats = typeof data.rentalStats === 'string' ? JSON.parse(data.rentalStats) : data.rentalStats || [];
    } catch (e) {
      console.error("Failed to parse rentalStats:", e);
    }

    try {
      topBookings = typeof data.topBookings === 'string' ? JSON.parse(data.topBookings) : data.topBookings || [];
    } catch (e) {
      console.error("Failed to parse topBookings:", e);
    }

    res.json({
      totalCars: data.totalCars || 0,
      totalRentals: data.totalRentals || 0,
      totalIncome: data.totalIncome || 0,
      rentalStats,
      topBookings,
      currentYear: data.currentYear || yearNum,
    });
  });
});

// ✅ Endpoint: Tahun-Tahun yang Memiliki Data
router.get("/available-years", authenticate, (req, res) => {
  const sql = `
    SELECT DISTINCT YEAR(tgl_sewa) AS year
    FROM pemesanan
    WHERE tgl_sewa IS NOT NULL
    ORDER BY year DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching available years:", err);
      return res.status(500).json({ error: "Failed to fetch years" });
    }

    const years = results.map(row => row.year);
    res.json(years);
  });
});

module.exports = router;
