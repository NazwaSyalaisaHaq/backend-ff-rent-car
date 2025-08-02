// hashPassword.js
const bcrypt = require('bcrypt');

const passwordPlain = 'admin123'; // Ganti dengan password yang ingin kamu hash

bcrypt.hash(passwordPlain, 10, (err, hash) => {
  if (err) {
    console.error('Gagal hash:', err);
  } else {
    console.log('Password yang sudah di-hash:', hash);
  }
});
