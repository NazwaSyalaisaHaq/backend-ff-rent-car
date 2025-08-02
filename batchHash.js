const bcrypt = require('bcrypt');

const users = [
  { username: 'awa', password: 'awa123' },
  { username: 'nova', password: 'nova345' },
];

users.forEach((user) => {
  bcrypt.hash(user.password, 10, (err, hash) => {
    if (err) {
      console.error(`Gagal hash untuk ${user.username}:`, err);
    } else {
      console.log(`INSERT INTO login (username, password) VALUES ('${user.username}', '${hash}');`);
    }
  });
});
