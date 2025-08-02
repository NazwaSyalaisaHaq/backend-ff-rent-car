const express = require('express');
const path = require('path');
const session = require('express-session');
const cors = require('cors');

// ⬇️ Import middleware & routes
const authenticate = require('./middleware/authenticate');
const bahanBakarRoutes = require('./routes/bahanbakar');
const opsiSewaRoutes = require('./routes/opsisewa');
const mobilRoutes = require('./routes/mobil');
const driverRoutes = require('./routes/driver');
const bookingRoutes = require('./routes/booking');
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');

const app = express();

// Middleware parsing body
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session setup
app.use(
  session({
    secret: 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // kalau pakai http localhost, jangan true
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);


// CORS setup
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
}));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use(express.static(path.join(__dirname, 'public')));

// ⬇️ Rute publik (tidak butuh login)
app.use('/api/bahanbakar', bahanBakarRoutes);
app.use('/api/opsisewa', opsiSewaRoutes);
app.use('/api/auth', authRoutes);

// ⬇️ Middleware untuk melindungi rute setelah ini
app.use(authenticate);

// ⬇️ Rute private (butuh login/session)
app.use('/api/mobil', mobilRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/booking', bookingRoutes);
app.use('/api/dashboard', dashboardRoutes);

// 404 handler
app.use((req, res, next) => {
  console.log(`[ERROR] Rute tidak ditemukan: ${req.method} ${req.url} - ${new Date().toISOString()}`);
  res.status(404).json({ error: `Rute ${req.method} ${req.url} tidak ditemukan` });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('[ERROR] Server error:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    timestamp: new Date().toISOString(),
  });
  res.status(500).json({
    error: 'Terjadi kesalahan di server!',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
