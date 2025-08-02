const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcrypt');

// LOGIN
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  db.query('SELECT * FROM login WHERE username = ?', [username], async (err, results) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (results.length === 0) return res.status(401).json({ error: 'Username tidak ditemukan' });

    const user = results[0];

    try {
      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        return res.status(401).json({ error: 'Password salah' });
      }

      req.session.userId = user.id_user;

      res.json({
        success: true, // Tambahkan ini!
        message: 'Login berhasil',
        user: { id: user.id_user, username: user.username },
      });

    } catch (err) {
      console.error('Compare error:', err);
      res.status(500).json({ error: 'Terjadi kesalahan saat memverifikasi password' });
    }
  });
});

// LOGOUT
router.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ error: 'Gagal logout' });
    res.json({ message: 'Logout berhasil' });
  });
});

// CEK STATUS LOGIN
router.get('/check', (req, res) => {
  if (req.session.userId) {
    res.json({ loggedIn: true, userId: req.session.userId });
  } else {
    res.json({ loggedIn: false });
  }
});

module.exports = router;
