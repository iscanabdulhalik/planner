const express = require('express');
const db = require('../database');
const router = express.Router();

// Login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  const storedUser = db.prepare('SELECT value FROM settings WHERE key = ?').get('auth_username');
  const storedPass = db.prepare('SELECT value FROM settings WHERE key = ?').get('auth_password');

  // Default credentials if not set
  const validUser = storedUser?.value || 'admin';
  const validPass = storedPass?.value || 'planner123';

  if (username === validUser && password === validPass) {
    // Simple token (in production use JWT)
    const token = Buffer.from(`${username}:${Date.now()}`).toString('base64');
    
    // Store token
    db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
      .run('auth_token', token);
    
    res.json({ success: true, token });
  } else {
    res.status(401).json({ error: 'Geçersiz kullanıcı adı veya şifre' });
  }
});

// Verify token
router.post('/verify', (req, res) => {
  const { token } = req.body;
  const storedToken = db.prepare('SELECT value FROM settings WHERE key = ?').get('auth_token');
  
  if (storedToken?.value === token) {
    res.json({ valid: true });
  } else {
    res.status(401).json({ valid: false });
  }
});

// Logout
router.post('/logout', (req, res) => {
  db.prepare('DELETE FROM settings WHERE key = ?').run('auth_token');
  res.json({ success: true });
});

// Change password
router.post('/change-password', (req, res) => {
  const { currentPassword, newPassword, newUsername } = req.body;
  
  const storedPass = db.prepare('SELECT value FROM settings WHERE key = ?').get('auth_password');
  const validPass = storedPass?.value || 'planner123';
  
  if (currentPassword !== validPass) {
    return res.status(401).json({ error: 'Mevcut şifre yanlış' });
  }
  
  const stmt = db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`);
  
  if (newUsername) stmt.run('auth_username', newUsername);
  if (newPassword) stmt.run('auth_password', newPassword);
  
  res.json({ success: true, message: 'Kimlik bilgileri güncellendi' });
});

module.exports = router;
