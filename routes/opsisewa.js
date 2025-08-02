// routes/opsisewa.js
const express = require('express');
const router = express.Router();
const db = require('../db'); // Pastikan ini file koneksi ke database

// GET semua data dari tabel opsisewa
router.get('/', (req, res) => {
    const query = 'SELECT * FROM opsisewa';
    db.query(query, (err, results) => {
        if (err) {
            console.error('Gagal mengambil data opsi sewa:', err);
            return res.status(500).json({ error: 'Gagal mengambil data' });
        }
        res.json(results); // Mengirim seluruh data opsisewa ke frontend
    });
});

module.exports = router;

