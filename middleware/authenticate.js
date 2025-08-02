// middleware/authenticate.js
function authenticate(req, res, next) {
  if (req.session && req.session.userId) {
    next(); // lanjut ke route berikutnya
  } else {
    res.status(401).json({ error: 'Anda harus login terlebih dahulu' });
  }
}

module.exports = authenticate;
