require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { connectDB, getDBStatus } = require('./config/db');
const studentRoutes = require('./routes/students');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/Assets', express.static(path.join(__dirname, 'Assets')));

app.get('/api/health', (req, res) => {
  const db = getDBStatus();
  res.status(db.connected ? 200 : 503).json({
    ok: db.connected,
    server: 'running',
    database: db,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/students', studentRoutes);

// 404 handler for API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler
app.use((err, req, res, next) => {
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      error: `A student with this ${duplicateField} already exists.`,
    });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: messages[0] || 'Validation failed', details: messages });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path}: ${err.value}` });
  }

  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// SPA fallback to index.html for non-API requests
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

async function start() {
  try {
    await connectDB();
  } catch (err) {
    console.warn(`Initial MongoDB connection failed: ${err.message}`);
    console.warn('Server will still start; API routes will return 503 until MongoDB is reachable.');
  }

  const server = app.listen(PORT, () => {
    console.log(`Student Database Server listening on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    console.log('\nShutting down gracefully...');
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (require.main === module) {
  start();
}

module.exports = app;
